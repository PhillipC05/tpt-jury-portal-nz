// Package models defines the domain types for the jury management system.
package models

import (
	"time"

	"github.com/google/uuid"
)

// SummonsStatus represents the lifecycle state of a jury summons.
type SummonsStatus string

const (
	SummonsStatusSent         SummonsStatus = "sent"
	SummonsStatusReceived     SummonsStatus = "received"
	SummonsStatusResponded    SummonsStatus = "responded"
	SummonsStatusAppeared     SummonsStatus = "appeared"
	SummonsStatusExcusals     SummonsStatus = "excused"
	SummonsStatusDisqualified SummonsStatus = "disqualified"
)

// QuestionnaireStatus represents the status of a juror eligibility questionnaire.
type QuestionnaireStatus string

const (
	QuestionnaireStatusPending    QuestionnaireStatus = "pending"
	QuestionnaireStatusCompleted  QuestionnaireStatus = "completed"
	QuestionnaireStatusDisqualified QuestionnaireStatus = "disqualified"
)

// PanelStatus represents the status of a jury panel for a court sitting.
type PanelStatus string

const (
	PanelStatusPending   PanelStatus = "pending"
	PanelStatusSeated    PanelStatus = "seated"
	PanelStatusStandby   PanelStatus = "standby"
	PanelStatusDismissed PanelStatus = "dismissed"
)

// ExcusalReason represents a reason for excusal from jury service.
type ExcusalReason string

const (
	ExcusalReasonMedical       ExcusalReason = "medical"
	ExcusalReasonHardship      ExcusalReason = "hardship"
	ExcusalReasonEmployment    ExcusalReason = "employment"
	ExcusalReasonCaregiving    ExcusalReason = "caregiving"
	ExcusalReasonStudent       ExcusalReason = "student"
	ExcusalReasonOther         ExcusalReason = "other"
)

// Summons represents a jury summons issued to a citizen.
type Summons struct {
	ID                uuid.UUID     `json:"id"`
	Token             string        `json:"token"`             // Secure lookup token for unauthenticated access
	RealMeSubjectID   string        `json:"realMeSubjectId,omitempty"` // RealMe subject after login
	FullName          string        `json:"fullName"`
	DOB               string        `json:"dob"`               // YYYY-MM-DD
	Address           string        `json:"address"`
	CourtLocation     string        `json:"courtLocation"`
	AppearanceDate    time.Time     `json:"appearanceDate"`
	AppearanceTime    string        `json:"appearanceTime"`
	Status            SummonsStatus `json:"status"`
	Response          string        `json:"response,omitempty"` // "attend", "excuse", "defer"
	ResponseNote      string        `json:"responseNote,omitempty"`
	DeferralDate      *time.Time    `json:"deferralDate,omitempty"`
	ExcusalReason     ExcusalReason `json:"excusalReason,omitempty"`
	CreatedAt         time.Time     `json:"createdAt"`
	UpdatedAt         time.Time     `json:"updatedAt"`
}

// Questionnaire represents a juror eligibility questionnaire response.
type Questionnaire struct {
	ID                uuid.UUID            `json:"id"`
	SummonsID         uuid.UUID            `json:"summonsId"`
	RealMeSubjectID   string               `json:"realMeSubjectId"`
	IsNZCitizen       bool                 `json:"isNzCitizen"`
	IsResident        bool                 `json:"isResident"`
	ConvictRecord     string               `json:"convictRecord"`     // "none", "minor", "serious"
	ConvictionDetail  string               `json:"convictionDetail,omitempty"`
	Occupation        string               `json:"occupation,omitempty"`
	Employer          string               `json:"employer,omitempty"`
	HasMedicalCondition bool               `json:"hasMedicalCondition"`
	MedicalDetail     string               `json:"medicalDetail,omitempty"`
	HasCaregivingDuties bool               `json:"hasCaregivingDuties"`
	CaregivingDetail  string               `json:"caregivingDetail,omitempty"`
	IsStudent         bool                 `json:"isStudent"`
	StudentDetail     string               `json:"studentDetail,omitempty"`
	ServiceInLastTwoYears bool             `json:"serviceInLastTwoYears"`
	PreviousServiceDate *time.Time         `json:"previousServiceDate,omitempty"`
	DisqualificationReason string          `json:"disqualificationReason,omitempty"`
	Status            QuestionnaireStatus  `json:"status"`
	CreatedAt         time.Time            `json:"createdAt"`
	UpdatedAt         time.Time            `json:"updatedAt"`
}

// Panel represents a jury panel for a specific court sitting.
type Panel struct {
	ID              uuid.UUID   `json:"id"`
	CourtLocation   string      `json:"courtLocation"`
	SittingDate     time.Time   `json:"sittingDate"`
	JudgeName       string      `json:"judgeName"`
	CaseNumber      string      `json:"caseNumber"`
	CaseType        string      `json:"caseType"` // "criminal", "civil", "family"
	JurorCount      int         `json:"jurorCount"`
	Status          PanelStatus `json:"status"`
	CreatedAt       time.Time   `json:"createdAt"`
	UpdatedAt       time.Time   `json:"updatedAt"`
}

// PanelMember links a summoned juror to a panel.
type PanelMember struct {
	ID        uuid.UUID   `json:"id"`
	PanelID   uuid.UUID   `json:"panelId"`
	SummonsID uuid.UUID   `json:"summonsId"`
	FullName  string      `json:"fullName"`
	Status    PanelStatus `json:"status"`
	SelectedAt time.Time  `json:"selectedAt"`
}

// Excusal represents an approved or denied excusal request.
type Excusal struct {
	ID              uuid.UUID     `json:"id"`
	SummonsID       uuid.UUID     `json:"summonsId"`
	RealMeSubjectID string        `json:"realMeSubjectId"`
	Reason          ExcusalReason `json:"reason"`
	Detail          string        `json:"detail"`
	Approved        bool          `json:"approved"`
	ReviewedBy      string        `json:"reviewedBy,omitempty"`
	DecisionNote    string        `json:"decisionNote,omitempty"`
	CreatedAt       time.Time     `json:"createdAt"`
	ReviewedAt      *time.Time    `json:"reviewedAt,omitempty"`
}

// SummonsClaimRequest is the payload for claiming a summons via token and RealMe login.
type SummonsClaimRequest struct {
	Token string `json:"token"`
}

// QuestionnaireSubmission is the payload for submitting eligibility answers.
type QuestionnaireSubmission struct {
	IsNZCitizen              bool       `json:"isNzCitizen"`
	IsResident               bool       `json:"isResident"`
	ConvictRecord            string     `json:"convictRecord"`
	ConvictionDetail         string     `json:"convictionDetail,omitempty"`
	Occupation               string     `json:"occupation,omitempty"`
	Employer                 string     `json:"employer,omitempty"`
	HasMedicalCondition      bool       `json:"hasMedicalCondition"`
	MedicalDetail            string     `json:"medicalDetail,omitempty"`
	HasCaregivingDuties      bool       `json:"hasCaregivingDuties"`
	CaregivingDetail         string     `json:"caregivingDetail,omitempty"`
	IsStudent                bool       `json:"isStudent"`
	StudentDetail            string     `json:"studentDetail,omitempty"`
	ServiceInLastTwoYears    bool       `json:"serviceInLastTwoYears"`
	PreviousServiceDate      *time.Time `json:"previousServiceDate,omitempty"`
}

// ExcusalRequest is the payload for requesting excusal from jury service.
type ExcusalRequest struct {
	Reason ExcusalReason `json:"reason"`
	Detail string        `json:"detail"`
}

// SummonsResponse is the payload for responding to a summons.
type SummonsResponse struct {
	Response    string     `json:"response"` // "attend", "excuse", "defer"
	ResponseNote string    `json:"responseNote,omitempty"`
	DeferralDate *time.Time `json:"deferralDate,omitempty"`
}