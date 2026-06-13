// Package services provides business logic for the jury management system.
package services

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"log/slog"
	"time"

	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/models"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/repository"
)

// ErrNotFound is returned when a requested entity does not exist.
var ErrNotFound = errors.New("not found")

// ErrForbidden is returned when an action is not permitted for the requesting user.
var ErrForbidden = errors.New("forbidden")

// ErrConflict is returned when an action conflicts with existing state.
var ErrConflict = errors.New("conflict")

// SummonsService handles digital summons dispatch and management.
type SummonsService struct {
	repo   *repository.JuryRepository
	logger *slog.Logger
}

// NewSummonsService creates a new summons service.
func NewSummonsService(repo *repository.JuryRepository, logger *slog.Logger) *SummonsService {
	return &SummonsService{
		repo:   repo,
		logger: logger.With("service", "summons"),
	}
}

// generateToken creates a cryptographically random 32-character hex token.
func generateToken() (string, error) {
	b := make([]byte, 16)
	if _, err := rand.Read(b); err != nil {
		return "", fmt.Errorf("summons: generate token: %w", err)
	}
	return hex.EncodeToString(b), nil
}

// DispatchSummons creates and issues a new jury summons with a secure token.
// Returns the summons with the token for external distribution (e.g., email, postal).
func (s *SummonsService) DispatchSummons(ctx context.Context, fullName, dob, address, courtLocation string, appearanceDate time.Time, appearanceTime string) (*models.Summons, error) {
	token, err := generateToken()
	if err != nil {
		return nil, err
	}

	summons := &models.Summons{
		Token:          token,
		FullName:       fullName,
		DOB:            dob,
		Address:        address,
		CourtLocation:  courtLocation,
		AppearanceDate: appearanceDate,
		AppearanceTime: appearanceTime,
		Status:         models.SummonsStatusSent,
	}

	if err := s.repo.CreateSummons(ctx, summons); err != nil {
		return nil, fmt.Errorf("summons: dispatch: %w", err)
	}

	s.logger.InfoContext(ctx, "summons dispatched", "id", summons.ID, "token_prefix", token[:8])
	return summons, nil
}

// LookupSummons retrieves a summons by its secure token.
func (s *SummonsService) LookupSummons(ctx context.Context, token string) (*models.Summons, error) {
	summons, err := s.repo.GetSummonsByToken(ctx, token)
	if err != nil {
		return nil, fmt.Errorf("summons: lookup: %w", err)
	}
	return summons, nil
}

// ClaimSummons links a summons to a RealMe-authenticated user.
func (s *SummonsService) ClaimSummons(ctx context.Context, summonsID uuid.UUID, subjectID string) (*models.Summons, error) {
	summons, err := s.repo.GetSummonsByID(ctx, summonsID)
	if err != nil {
		return nil, fmt.Errorf("summons: claim: get: %w", err)
	}
	if summons == nil {
		return nil, fmt.Errorf("summons: claim: %w", ErrNotFound)
	}

	if summons.RealMeSubjectID != "" && summons.RealMeSubjectID != subjectID {
		return nil, fmt.Errorf("summons: claim: %w: already claimed by another user", ErrConflict)
	}

	if err := s.repo.UpdateSummonsClaim(ctx, summonsID, subjectID); err != nil {
		return nil, fmt.Errorf("summons: claim: %w", err)
	}

	summons.RealMeSubjectID = subjectID
	summons.Status = models.SummonsStatusReceived
	s.logger.InfoContext(ctx, "summons claimed", "id", summonsID, "subject", subjectID)
	return summons, nil
}

// RespondToSummons records the summoned person's response (attend, excuse, defer).
func (s *SummonsService) RespondToSummons(ctx context.Context, summonsID uuid.UUID, resp *models.SummonsResponse, subjectID string) error {
	summons, err := s.repo.GetSummonsByID(ctx, summonsID)
	if err != nil {
		return fmt.Errorf("summons: respond: get: %w", err)
	}
	if summons == nil {
		return fmt.Errorf("summons: respond: %w", ErrNotFound)
	}
	if summons.RealMeSubjectID != subjectID {
		return fmt.Errorf("summons: respond: %w: not owned by user", ErrForbidden)
	}

	if err := s.repo.UpdateSummonsResponse(ctx, summonsID, resp); err != nil {
		return fmt.Errorf("summons: respond: %w", err)
	}

	s.logger.InfoContext(ctx, "summons response recorded", "id", summonsID, "response", resp.Response)
	return nil
}

// GetMySummons retrieves all summons for a RealMe subject.
func (s *SummonsService) GetMySummons(ctx context.Context, subjectID string) ([]models.Summons, error) {
	summons, err := s.repo.GetSummonsBySubjectID(ctx, subjectID)
	if err != nil {
		return nil, fmt.Errorf("summons: get my: %w", err)
	}
	return summons, nil
}

// SubmitExcusal creates an excusal request for a summons owned by the given subject.
func (s *SummonsService) SubmitExcusal(ctx context.Context, summonsID uuid.UUID, subjectID string, req *models.ExcusalRequest) (*models.Excusal, error) {
	summons, err := s.repo.GetSummonsByID(ctx, summonsID)
	if err != nil {
		return nil, fmt.Errorf("summons: excusal: get: %w", err)
	}
	if summons == nil {
		return nil, fmt.Errorf("summons: excusal: %w", ErrNotFound)
	}
	if summons.RealMeSubjectID != subjectID {
		return nil, fmt.Errorf("summons: excusal: %w: not owned by user", ErrForbidden)
	}

	excusal := &models.Excusal{
		SummonsID:       summonsID,
		RealMeSubjectID: subjectID,
		Reason:          req.Reason,
		Detail:          req.Detail,
	}

	if err := s.repo.CreateExcusal(ctx, excusal); err != nil {
		return nil, fmt.Errorf("summons: excusal: create: %w", err)
	}

	s.logger.InfoContext(ctx, "excusal submitted", "summons_id", summonsID, "reason", req.Reason)
	return excusal, nil
}