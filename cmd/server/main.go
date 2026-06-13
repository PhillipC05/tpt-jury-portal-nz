// Command server is the HTTP entrypoint for the Secure Jury Duty Portal API.
//
// It configures routes, database, RealMe authentication, and graceful shutdown.
//
// Usage:
//
//	export DATABASE_URL="postgres://tptnz:tptnz_dev@localhost:5432/tptnz?sslmode=disable"
//	go run ./cmd/server
package main

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/handlers"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/models"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/repository"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/services"
	"github.com/tpt-nz/realme-go"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo}))
	slog.SetDefault(logger)

	cfg := loadConfig(logger)

	// Database pool
	pool, err := pgxpool.New(context.Background(), cfg.DatabaseURL)
	if err != nil {
		logger.Error("failed to create database pool", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	// RealMe provider
	realMeCfg := realme.Config{
		Environment:        realme.Environment(cfg.RealMeEnvironment),
		CertFile:           cfg.RealMeCertFile,
		KeyFile:            cfg.RealMeKeyFile,
		EntityID:           cfg.RealMeEntityID,
		ACSURL:             cfg.RealMeACSURL,
		IdPMetadataFile:    cfg.RealMeIdPMetadataFile,
		IdPMetadataURL:     cfg.RealMeIdPMetadataURL,
		ForceAuthn:         true,
		AllowIDPInitiated:  false,
		SessionCookieName:  "tpt-jury-portal-session",
		SessionMaxAge:      1800, // 30 minutes in seconds
	}

	realMeProvider, err := realme.NewProvider(realMeCfg)
	if err != nil {
		logger.Error("failed to create RealMe provider", "error", err)
		os.Exit(1)
	}

	// Repository
	juryRepo := repository.NewJuryRepository(pool)

	// Services
	summonsSvc := services.NewSummonsService(juryRepo, logger)
	eligibilitySvc := services.NewEligibilityService(juryRepo, logger)
	panelSvc := services.NewPanelService(juryRepo, logger)

	// Handlers
	jurorHandler := handlers.NewJurorHandler(summonsSvc, eligibilitySvc, logger)
	courtHandler := handlers.NewCourtHandler(panelSvc, logger)
	authHandler := handlers.NewAuthHandler(realMeProvider, logger)

	// Router
	r := chi.NewRouter()

	// Middleware
	r.Use(middleware.RequestID)
	r.Use(middleware.RealIP)
	r.Use(middleware.Logger)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Timeout(60 * time.Second))

	// CORS for web frontend
	r.Use(corsMiddleware)

	// Health check
	r.Get("/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"status":"ok"}`))
	})

	// RealMe auth routes
	r.Route("/auth", func(r chi.Router) {
		r.Get("/login", authHandler.Login)
		r.Get("/callback", authHandler.Callback)
		r.Get("/logout", authHandler.Logout)
		r.Get("/metadata", authHandler.Metadata)
		r.With(realMeProvider.RequireLogin()).Get("/status", authHandler.Status)
	})

	// Public routes (summons lookup by token - no auth required)
	r.Get("/summons/lookup/{token}", jurorHandler.LookupSummons)

	// Protected juror routes (require RealMe Verified identity)
	r.Group(func(r chi.Router) {
		r.Use(realMeProvider.RequireVerified())

		r.Post("/summons/claim", jurorHandler.ClaimSummons)
		r.Get("/summons/my", jurorHandler.GetMySummons)
		r.Post("/summons/{id}/respond", jurorHandler.RespondToSummons)
		r.Post("/summons/{id}/questionnaire", jurorHandler.SubmitQuestionnaire)
		r.Get("/summons/{id}/questionnaire", jurorHandler.GetQuestionnaire)
	})

	// Court staff routes (require RealMe Verified identity)
	r.Group(func(r chi.Router) {
		r.Use(realMeProvider.RequireVerified())

		r.Get("/court/summons", courtHandler.ListAllSummons)
		r.Post("/court/summons", courtHandler.DispatchSummons)
		r.Get("/court/panels", courtHandler.ListPanels)
		r.Post("/court/panels", courtHandler.CreatePanel)
		r.Get("/court/panels/{id}", courtHandler.GetPanel)
		r.Post("/court/panels/members", courtHandler.AddJurorToPanel)
		r.Get("/court/excusals", func(w http.ResponseWriter, r *http.Request) {
			excusals, err := panelSvc.GetPendingExcusals(r.Context())
			if err != nil {
				logger.ErrorContext(r.Context(), "list excusals failed", "error", err)
				respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list excusals"})
				return
			}
			if excusals == nil {
				excusals = []models.Excusal{}
			}
			respondJSON(w, http.StatusOK, excusals)
		})
		r.Post("/court/excusals/{id}/review", courtHandler.ReviewExcusal)
	})

	// Server
	addr := cfg.ListenAddr
	if addr == "" {
		addr = ":8080"
	}

	srv := &http.Server{
		Addr:         addr,
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	// Graceful shutdown
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	go func() {
		logger.Info("server starting", "addr", addr)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			logger.Error("server error", "error", err)
			os.Exit(1)
		}
	}()

	<-ctx.Done()
	logger.Info("shutting down gracefully...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Error("shutdown error", "error", err)
		os.Exit(1)
	}

	logger.Info("server stopped")
}

// Config holds all application configuration.
type Config struct {
	ListenAddr           string
	DatabaseURL          string
	RealMeEnvironment    string
	RealMeCertFile       string
	RealMeKeyFile        string
	RealMeEntityID       string
	RealMeACSURL         string
	RealMeIdPMetadataFile string
	RealMeIdPMetadataURL  string
	CookieDomain         string
}

func loadConfig(logger *slog.Logger) *Config {
	cfg := &Config{
		ListenAddr:           getEnv("LISTEN_ADDR", ":8080"),
		DatabaseURL:          getEnv("DATABASE_URL", "postgres://tptnz:tptnz_dev@localhost:5432/tptnz?sslmode=disable"),
		RealMeEnvironment:    getEnv("REALME_ENVIRONMENT", "mts"),
		RealMeCertFile:       getEnv("REALME_CERT_FILE", "certs/sp.crt"),
		RealMeKeyFile:        getEnv("REALME_KEY_FILE", "certs/sp.key"),
		RealMeEntityID:       getEnv("REALME_ENTITY_ID", "http://localhost:8080/auth/metadata"),
		RealMeACSURL:         getEnv("REALME_ACS_URL", "http://localhost:8080/auth/callback"),
		RealMeIdPMetadataFile: getEnv("REALME_IDP_METADATA_FILE", ""),
		RealMeIdPMetadataURL:  getEnv("REALME_IDP_METADATA_URL", ""),
		CookieDomain:         getEnv("COOKIE_DOMAIN", ""),
	}

	if cfg.RealMeIdPMetadataFile == "" && cfg.RealMeIdPMetadataURL == "" {
		cfg.RealMeIdPMetadataURL = "http://localhost:8081/metadata"
		logger.Warn("no RealMe IdP metadata configured, using mock IdP URL", "url", cfg.RealMeIdPMetadataURL)
	}

	return cfg
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.Header().Set("Access-Control-Allow-Credentials", "true")

		if r.Method == "OPTIONS" {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func respondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if data != nil {
		json.NewEncoder(w).Encode(data)
	}
}