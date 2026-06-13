// Package handlers provides HTTP handlers for the jury management API.
package handlers

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/models"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/services"
	"github.com/tpt-nz/realme-go"
)

// SummonsService is the interface the juror handler depends on.
type SummonsService interface {
	LookupSummons(ctx context.Context, token string) (*models.Summons, error)
	ClaimSummons(ctx context.Context, summonsID uuid.UUID, subjectID string) (*models.Summons, error)
	RespondToSummons(ctx context.Context, summonsID uuid.UUID, resp *models.SummonsResponse, subjectID string) error
	GetMySummons(ctx context.Context, subjectID string) ([]models.Summons, error)
	SubmitExcusal(ctx context.Context, summonsID uuid.UUID, subjectID string, req *models.ExcusalRequest) (*models.Excusal, error)
}

// EligibilityService is the interface the juror handler depends on.
type EligibilityService interface {
	SubmitQuestionnaire(ctx context.Context, summonsID uuid.UUID, subjectID string, sub *models.QuestionnaireSubmission) (*models.Questionnaire, error)
	GetQuestionnaire(ctx context.Context, summonsID uuid.UUID) (*models.Questionnaire, error)
}

// JurorHandler handles juror-facing endpoints for summons, questionnaires, and excusals.
type JurorHandler struct {
	summonsSvc     *services.SummonsService
	eligibilitySvc *services.EligibilityService
	logger         *slog.Logger
}

// NewJurorHandler creates a new juror handler.
func NewJurorHandler(summonsSvc *services.SummonsService, eligibilitySvc *services.EligibilityService, logger *slog.Logger) *JurorHandler {
	return &JurorHandler{
		summonsSvc:     summonsSvc,
		eligibilitySvc: eligibilitySvc,
		logger:         logger.With("handler", "juror"),
	}
}

// LookupSummons allows a juror to look up their summons by token (no auth required).
func (h *JurorHandler) LookupSummons(w http.ResponseWriter, r *http.Request) {
	token := chi.URLParam(r, "token")
	if token == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "token is required"})
		return
	}

	summons, err := h.summonsSvc.LookupSummons(r.Context(), token)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "lookup summons failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to lookup summons"})
		return
	}
	if summons == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "summons not found"})
		return
	}

	respondJSON(w, http.StatusOK, summons)
}

// ClaimSummons links a summons to the authenticated RealMe user.
func (h *JurorHandler) ClaimSummons(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var req models.SummonsClaimRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	summons, err := h.summonsSvc.LookupSummons(r.Context(), req.Token)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "lookup summons during claim failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to claim summons"})
		return
	}
	if summons == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "summons not found"})
		return
	}

	claimed, err := h.summonsSvc.ClaimSummons(r.Context(), summons.ID, identity.FLT)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "claim summons failed", "error", err)
		switch {
		case errors.Is(err, services.ErrNotFound):
			respondJSON(w, http.StatusNotFound, map[string]string{"error": "summons not found"})
		case errors.Is(err, services.ErrConflict):
			respondJSON(w, http.StatusConflict, map[string]string{"error": "summons already claimed by another user"})
		default:
			respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to claim summons"})
		}
		return
	}

	respondJSON(w, http.StatusOK, claimed)
}

// RespondToSummons records the summoned person's response (attend/excuse/defer).
func (h *JurorHandler) RespondToSummons(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	summonsIDStr := chi.URLParam(r, "id")
	summonsID, err := uuid.Parse(summonsIDStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid summons id"})
		return
	}

	var req models.SummonsResponse
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if req.Response != "attend" && req.Response != "excuse" && req.Response != "defer" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "response must be 'attend', 'excuse', or 'defer'"})
		return
	}

	if err := h.summonsSvc.RespondToSummons(r.Context(), summonsID, &req, identity.FLT); err != nil {
		h.logger.ErrorContext(r.Context(), "respond to summons failed", "error", err)
		switch {
		case errors.Is(err, services.ErrNotFound):
			respondJSON(w, http.StatusNotFound, map[string]string{"error": "summons not found"})
		case errors.Is(err, services.ErrForbidden):
			respondJSON(w, http.StatusForbidden, map[string]string{"error": "you do not own this summons"})
		default:
			respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to record response"})
		}
		return
	}

	respondJSON(w, http.StatusOK, map[string]string{"status": "response recorded"})
}

// GetMySummons returns all summons for the authenticated user.
func (h *JurorHandler) GetMySummons(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	summons, err := h.summonsSvc.GetMySummons(r.Context(), identity.FLT)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get my summons failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to get summons"})
		return
	}

	if summons == nil {
		summons = []models.Summons{}
	}

	respondJSON(w, http.StatusOK, summons)
}

// SubmitQuestionnaire submits the juror eligibility questionnaire.
func (h *JurorHandler) SubmitQuestionnaire(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	var sub models.QuestionnaireSubmission
	if err := json.NewDecoder(r.Body).Decode(&sub); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	summonsIDStr := chi.URLParam(r, "id")
	summonsID, err := uuid.Parse(summonsIDStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid summons id"})
		return
	}

	q, err := h.eligibilitySvc.SubmitQuestionnaire(r.Context(), summonsID, identity.FLT, &sub)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "submit questionnaire failed", "error", err)
		switch {
		case errors.Is(err, services.ErrNotFound):
			respondJSON(w, http.StatusNotFound, map[string]string{"error": "summons not found"})
		case errors.Is(err, services.ErrForbidden):
			respondJSON(w, http.StatusForbidden, map[string]string{"error": "you do not own this summons"})
		default:
			respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to submit questionnaire"})
		}
		return
	}

	respondJSON(w, http.StatusCreated, q)
}

// GetQuestionnaire returns the questionnaire for a summons.
func (h *JurorHandler) GetQuestionnaire(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	summonsIDStr := chi.URLParam(r, "id")
	summonsID, err := uuid.Parse(summonsIDStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid summons id"})
		return
	}

	q, err := h.eligibilitySvc.GetQuestionnaire(r.Context(), summonsID)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "get questionnaire failed", "error", err)
		respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to get questionnaire"})
		return
	}
	if q == nil {
		respondJSON(w, http.StatusNotFound, map[string]string{"error": "questionnaire not found"})
		return
	}
	if q.RealMeSubjectID != identity.FLT {
		respondJSON(w, http.StatusForbidden, map[string]string{"error": "you do not own this questionnaire"})
		return
	}

	respondJSON(w, http.StatusOK, q)
}

// SubmitExcusal records a juror's excusal request with a reason and details.
func (h *JurorHandler) SubmitExcusal(w http.ResponseWriter, r *http.Request) {
	identity := realme.IdentityFromContext(r.Context())
	if identity == nil {
		respondJSON(w, http.StatusUnauthorized, map[string]string{"error": "unauthorized"})
		return
	}

	summonsIDStr := chi.URLParam(r, "id")
	summonsID, err := uuid.Parse(summonsIDStr)
	if err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid summons id"})
		return
	}

	var req models.ExcusalRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid request body"})
		return
	}

	if req.Reason == "" {
		respondJSON(w, http.StatusBadRequest, map[string]string{"error": "reason is required"})
		return
	}

	excusal, err := h.summonsSvc.SubmitExcusal(r.Context(), summonsID, identity.FLT, &req)
	if err != nil {
		h.logger.ErrorContext(r.Context(), "submit excusal failed", "error", err)
		switch {
		case errors.Is(err, services.ErrNotFound):
			respondJSON(w, http.StatusNotFound, map[string]string{"error": "summons not found"})
		case errors.Is(err, services.ErrForbidden):
			respondJSON(w, http.StatusForbidden, map[string]string{"error": "you do not own this summons"})
		default:
			respondJSON(w, http.StatusInternalServerError, map[string]string{"error": "failed to submit excusal"})
		}
		return
	}

	respondJSON(w, http.StatusCreated, excusal)
}

// respondJSON writes a JSON response.
func respondJSON(w http.ResponseWriter, status int, data interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if data != nil {
		json.NewEncoder(w).Encode(data)
	}
}