package services

import (
	"context"
	"fmt"
	"log/slog"

	"github.com/google/uuid"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/models"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/repository"
)

// EligibilityService handles juror eligibility checks and questionnaire management.
type EligibilityService struct {
	repo   *repository.JuryRepository
	logger *slog.Logger
}

// NewEligibilityService creates a new eligibility service.
func NewEligibilityService(repo *repository.JuryRepository, logger *slog.Logger) *EligibilityService {
	return &EligibilityService{
		repo:   repo,
		logger: logger.With("service", "eligibility"),
	}
}

// SubmitQuestionnaire processes a juror eligibility questionnaire and checks for disqualifications.
// Eligibility rules (NZ Jury Act 1981 stubs):
//   - Must be a New Zealand citizen or resident.
//   - Must not have a serious criminal conviction (e.g., imprisonable for 3+ years).
//   - Not currently on bail or subject to a community sentence.
func (s *EligibilityService) SubmitQuestionnaire(ctx context.Context, summonsID uuid.UUID, subjectID string, sub *models.QuestionnaireSubmission) (*models.Questionnaire, error) {
	// Validate the summons exists and belongs to the user
	summons, err := s.repo.GetSummonsByID(ctx, summonsID)
	if err != nil {
		return nil, fmt.Errorf("eligibility: get summons: %w", err)
	}
	if summons == nil {
		return nil, fmt.Errorf("eligibility: %w", ErrNotFound)
	}
	if summons.RealMeSubjectID != subjectID {
		return nil, fmt.Errorf("eligibility: %w: summons not owned by user", ErrForbidden)
	}

	// Run eligibility checks
	disqualReason := s.checkDisqualification(sub)

	q := &models.Questionnaire{
		SummonsID:             summonsID,
		RealMeSubjectID:       subjectID,
		IsNZCitizen:           sub.IsNZCitizen,
		IsResident:            sub.IsResident,
		ConvictRecord:         sub.ConvictRecord,
		ConvictionDetail:      sub.ConvictionDetail,
		Occupation:            sub.Occupation,
		Employer:              sub.Employer,
		HasMedicalCondition:   sub.HasMedicalCondition,
		MedicalDetail:         sub.MedicalDetail,
		HasCaregivingDuties:   sub.HasCaregivingDuties,
		CaregivingDetail:      sub.CaregivingDetail,
		IsStudent:             sub.IsStudent,
		StudentDetail:         sub.StudentDetail,
		ServiceInLastTwoYears: sub.ServiceInLastTwoYears,
		PreviousServiceDate:   sub.PreviousServiceDate,
	}

	if disqualReason != "" {
		q.Status = models.QuestionnaireStatusDisqualified
		q.DisqualificationReason = disqualReason
	} else {
		q.Status = models.QuestionnaireStatusCompleted
	}

	if err := s.repo.CreateQuestionnaire(ctx, q); err != nil {
		return nil, fmt.Errorf("eligibility: create questionnaire: %w", err)
	}

	s.logger.InfoContext(ctx, "questionnaire submitted",
		"summons_id", summonsID,
		"status", q.Status,
		"disqualified", disqualReason != "",
	)

	return q, nil
}

// checkDisqualification runs eligibility rule checks against the questionnaire submission.
// Returns an empty string if eligible, or a reason string if disqualified.
func (s *EligibilityService) checkDisqualification(sub *models.QuestionnaireSubmission) string {
	// Citizenship/residency requirement (NZ Jury Act 1981 s6)
	if !sub.IsNZCitizen && !sub.IsResident {
		return "Not a New Zealand citizen or resident"
	}

	// Serious conviction check (NZ Jury Act 1981 s7)
	if sub.ConvictRecord == "serious" {
		return "Has a serious criminal conviction (imprisonment for 3+ years)"
	}

	// Minor conviction details may still be relevant
	if sub.ConvictRecord == "minor" {
		s.logger.Warn("minor conviction reported, manual review may be needed", "detail", sub.ConvictionDetail)
	}

	return ""
}

// GetQuestionnaire retrieves the questionnaire for a given summons.
func (s *EligibilityService) GetQuestionnaire(ctx context.Context, summonsID uuid.UUID) (*models.Questionnaire, error) {
	q, err := s.repo.GetQuestionnaireBySummonsID(ctx, summonsID)
	if err != nil {
		return nil, fmt.Errorf("eligibility: get questionnaire: %w", err)
	}
	return q, nil
}