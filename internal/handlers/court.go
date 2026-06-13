package handlers

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/models"
	"github.com/tpt-nz/realme-go"
)

// CourtPanelService provides panel management operations for court staff.
type CourtPanelService interface {
	ListAllSummons(ctx context.Context, limit, offset int) ([]models.Summons, int, error)
	DispatchSummons(ctx context.Context, fullName, dob, address, courtLocation string, appearanceDate time.Time, appearanceTime string) (*models.Summons, error)
	ListPanels(ctx context.Context) ([]models.Panel, error)
	CreatePanel(ctx context.Context, panel *models.Panel) (*models.Panel, error)
	GetPanel(ctx context.Context, id uuid.UUID) (*models.Panel, []models.PanelMember, error)
	AddJurorToPanel(ctx context.Context, panelID, summonsID uuid.UUID, fullName string) error
	GetPendingExcusals(ctx context.Context) ([]models.Excusal, error)
	ReviewExcusal(ctx context.Context, excusalID uuid.UUID, approved bool, reviewedBy string) error
}

// CourtHandler handles court staff-facing endpoints for panel management.
type CourtHandler struct {
	svc    CourtPanelService
	logger *slog.Logger
}

// NewCourtHandler creates a new court handler.
func NewCourtHandler(svc CourtPanelService, logger *slog.Logger) *CourtHandler {
	return &CourtHandler{
		svc:    svc,
		logger: logger.With("handler", "court"),
	}
}

// ListAllSummons returns all summons (staff view).
func (h *CourtHandler) ListAllSummons(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	summons, total, err := h.svc.ListAllSummons(r.Context(), 100, 0)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "list all summons failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list summons"})
		return
	}

	if summons == nil {
		summons = []models.Summons{}
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"items": summons,
		"total": total,
	})
}

// DispatchSummons creates a new jury summons (court staff action).
func (h *CourtHandler) DispatchSummons(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req struct {
		FullName       string    `json:"fullName"`
		DOB            string    `json:"dob"`
		Address        string    `json:"address"`
		CourtLocation  string    `json:"courtLocation"`
		AppearanceDate time.Time `json:"appearanceDate"`
		AppearanceTime string    `json:"appearanceTime"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if req.FullName == "" || req.CourtLocation == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "fullName and courtLocation are required"})
		return
	}

	summons, err := h.svc.DispatchSummons(r.Context(), req.FullName, req.DOB, req.Address, req.CourtLocation, req.AppearanceDate, req.AppearanceTime)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "dispatch summons failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to dispatch summons"})
		return
	}

	respondJSON(w, http.StatusCreated, summons)
}

// ListPanels returns all jury panels.
func (h *CourtHandler) ListPanels(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	panels, err := h.svc.ListPanels(r.Context())
	if err != nil {
		h.logger.ErrorContext(r.Context(), "list panels failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to list panels"})
		return
	}

	if panels == nil {
		panels = []models.Panel{}
	}

	respondJSON(w, http.StatusOK, panels)
}

// CreatePanel creates a new jury panel.
func (h *CourtHandler) CreatePanel(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req struct {
		CourtLocation string    `json:"courtLocation"`
		SittingDate   time.Time `json:"sittingDate"`
		JudgeName     string    `json:"judgeName"`
		CaseNumber    string    `json:"caseNumber"`
		CaseType      string    `json:"caseType"`
		JurorCount    int       `json:"jurorCount"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if req.CourtLocation == "" || req.CaseNumber == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "courtLocation and caseNumber are required"})
		return
	}

	panel := &models.Panel{
		CourtLocation: req.CourtLocation,
		SittingDate:   req.SittingDate,
		JudgeName:     req.JudgeName,
		CaseNumber:    req.CaseNumber,
		CaseType:      req.CaseType,
		JurorCount:    req.JurorCount,
		Status:        models.PanelStatusPending,
	}

	created, err := h.svc.CreatePanel(r.Context(), panel)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "create panel failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to create panel"})
		return
	}

	respondJSON(w, http.StatusCreated, created)
}

// GetPanel returns a panel with its members.
func (h *CourtHandler) GetPanel(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	panelIDStr := chi.URLParam(r, "id")
	panelID, err := uuid.Parse(panelIDStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid panel id"})
		return
	}

	panel, members, err := h.svc.GetPanel(r.Context(), panelID)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get panel failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to get panel"})
		return
	}
	if panel == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "panel not found"})
		return
	}

	if members == nil {
		members = []models.PanelMember{}
	}

	respondJSON(w, http.StatusOK, map[string]interface{}{
		"panel":   panel,
		"members": members,
	})
}

// AddJurorToPanel adds a summoned juror to a panel.
func (h *CourtHandler) AddJurorToPanel(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req struct {
		PanelID   string `json:"panelId"`
		SummonsID string `json:"summonsId"`
		FullName  string `json:"fullName"`
	}

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	panelID, err := uuid.Parse(req.PanelID)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid panel id"})
		return
	}

	summonsID, err := uuid.Parse(req.SummonsID)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid summons id"})
		return
	}

	if err := h.svc.AddJurorToPanel(r.Context(), panelID, summonsID, req.FullName); err != nil {
		h.logger.ErrorContext(r.Context(), "add juror to panel failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"status": "juror added to panel"})
}

// ReviewExcusal approves or denies a pending excusal request.
func (h *CourtHandler) ReviewExcusal(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	excusalIDStr := chi.URLParam(r, "id")
	excusalID, err := uuid.Parse(excusalIDStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid excusal id"})
		return
	}

	var req struct {
		Approved bool `json:"approved"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if err := h.svc.ReviewExcusal(r.Context(), excusalID, req.Approved, identity.FLT); err != nil {
		h.logger.ErrorContext(r.Context(), "review excusal failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"status": "excusal reviewed"})
}