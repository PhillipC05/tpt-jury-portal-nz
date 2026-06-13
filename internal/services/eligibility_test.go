package services

import (
	"log/slog"
	"os"
	"testing"

	"github.com/tpt-nz/tpt-jury-portal-nz/internal/models"
)

// TestEligibilityDisqualification verifies that disqualification logic works correctly.
func TestEligibilityDisqualification(t *testing.T) {
	logger := slog.New(slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelWarn}))
	svc := NewEligibilityService(nil, logger)

	tests := []struct {
		name     string
		sub      *models.QuestionnaireSubmission
		expected string // expected disqualification reason substring, empty if eligible
	}{
		{
			name: "eligible citizen with no record",
			sub: &models.QuestionnaireSubmission{
				IsNZCitizen:   true,
				IsResident:    true,
				ConvictRecord: "none",
			},
			expected: "",
		},
		{
			name: "disqualified non-citizen non-resident",
			sub: &models.QuestionnaireSubmission{
				IsNZCitizen:   false,
				IsResident:    false,
				ConvictRecord: "none",
			},
			expected: "Not a New Zealand citizen or resident",
		},
		{
			name: "disqualified serious conviction",
			sub: &models.QuestionnaireSubmission{
				IsNZCitizen:   true,
				IsResident:    true,
				ConvictRecord: "serious",
			},
			expected: "Has a serious criminal conviction (imprisonment for 3+ years)",
		},
		{
			name: "eligible resident with no record",
			sub: &models.QuestionnaireSubmission{
				IsNZCitizen:   false,
				IsResident:    true,
				ConvictRecord: "none",
			},
			expected: "",
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			reason := svc.checkDisqualification(tt.sub)
			if tt.expected == "" && reason != "" {
				t.Errorf("expected no disqualification, got: %s", reason)
			}
			if tt.expected != "" && reason != tt.expected {
				t.Errorf("expected %q, got %q", tt.expected, reason)
			}
		})
	}
}