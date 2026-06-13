package services

import (
	"context"
	"fmt"
	"log/slog"
	"time"

	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/models"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/repository"
)

// PanelService provides court staff panel management operations.
type PanelService struct {
	repo   *repository.JuryRepository
	logger *slog.Logger
}

// NewPanelService creates a new panel service.
func NewPanelService(repo *repository.JuryRepository, logger *slog.Logger) *PanelService {
	return &PanelService{
		repo:   repo,
		logger: logger.With("service", "panel"),
	}
}

// ListAllSummons returns all summons with pagination.
func (s *PanelService) ListAllSummons(ctx context.Context, limit, offset int) ([]models.Summons, int, error) {
	summons, total, err := s.repo.GetAllSummons(ctx, limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("panel: list summons: %w", err)
	}
	return summons, total, nil
}

// DispatchSummons creates a new summons (delegates to SummonsService logic via repo).
func (s *PanelService) DispatchSummons(ctx context.Context, fullName, dob, address, courtLocation string, appearanceDate time.Time, appearanceTime string) (*models.Summons, error) {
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
		return nil, fmt.Errorf("panel: dispatch: %w", err)
	}

	s.logger.InfoContext(ctx, "summons dispatched by court staff", "id", summons.ID, "name", fullName)
	return summons, nil
}

// ListPanels returns all jury panels.
func (s *PanelService) ListPanels(ctx context.Context) ([]models.Panel, error) {
	panels, err := s.repo.ListPanels(ctx)
	if err != nil {
		return nil, fmt.Errorf("panel: list: %w", err)
	}
	return panels, nil
}

// CreatePanel creates a new jury panel.
func (s *PanelService) CreatePanel(ctx context.Context, panel *models.Panel) (*models.Panel, error) {
	if err := s.repo.CreatePanel(ctx, panel); err != nil {
		return nil, fmt.Errorf("panel: create: %w", err)
	}
	s.logger.InfoContext(ctx, "panel created", "id", panel.ID, "case", panel.CaseNumber)
	return panel, nil
}

// GetPanel retrieves a panel with its members.
func (s *PanelService) GetPanel(ctx context.Context, id uuid.UUID) (*models.Panel, []models.PanelMember, error) {
	panel, err := s.repo.GetPanelByID(ctx, id)
	if err != nil {
		return nil, nil, fmt.Errorf("panel: get: %w", err)
	}
	if panel == nil {
		return nil, nil, nil
	}

	members, err := s.repo.GetPanelMembers(ctx, id)
	if err != nil {
		return nil, nil, fmt.Errorf("panel: get members: %w", err)
	}
	return panel, members, nil
}

// AddJurorToPanel adds a juror to a panel.
func (s *PanelService) AddJurorToPanel(ctx context.Context, panelID, summonsID uuid.UUID, fullName string) error {
	pm := &models.PanelMember{
		PanelID:   panelID,
		SummonsID: summonsID,
		FullName:  fullName,
		Status:    models.PanelStatusPending,
	}
	if err := s.repo.AddPanelMember(ctx, pm); err != nil {
		return fmt.Errorf("panel: add juror: %w", err)
	}
	s.logger.InfoContext(ctx, "juror added to panel", "panel_id", panelID, "summons_id", summonsID, "name", fullName)
	return nil
}

// GetPendingExcusals returns all excusal requests pending review.
func (s *PanelService) GetPendingExcusals(ctx context.Context) ([]models.Excusal, error) {
	excusals, err := s.repo.ListPendingExcusals(ctx)
	if err != nil {
		return nil, fmt.Errorf("panel: pending excusals: %w", err)
	}
	return excusals, nil
}

// UpdatePanelStatus changes the status of a panel.
func (s *PanelService) UpdatePanelStatus(ctx context.Context, id uuid.UUID, status models.PanelStatus) error {
	if err := s.repo.UpdatePanelStatus(ctx, id, status); err != nil {
		return fmt.Errorf("panel: update status: %w", err)
	}
	s.logger.InfoContext(ctx, "panel status updated", "id", id, "status", status)
	return nil
}

// UpdatePanelMemberStatus changes the status of a panel member.
func (s *PanelService) UpdatePanelMemberStatus(ctx context.Context, memberID uuid.UUID, status models.PanelStatus) error {
	if err := s.repo.UpdatePanelMemberStatus(ctx, memberID, status); err != nil {
		return fmt.Errorf("panel: update member status: %w", err)
	}
	s.logger.InfoContext(ctx, "panel member status updated", "member_id", memberID, "status", status)
	return nil
}

// ReviewExcusal approves or denies a pending excusal request.
func (s *PanelService) ReviewExcusal(ctx context.Context, excusalID uuid.UUID, approved bool, reviewedBy string) error {
	decisionNote := "excused"
	if !approved {
		decisionNote = "denied"
	}

	if err := s.repo.ReviewExcusal(ctx, excusalID, approved, reviewedBy, decisionNote); err != nil {
		return fmt.Errorf("panel: review excusal: %w", err)
	}

	s.logger.InfoContext(ctx, "excusal reviewed", "id", excusalID, "approved", approved, "reviewed_by", reviewedBy)
	return nil
}