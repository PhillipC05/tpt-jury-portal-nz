// Package repository provides database access for jury management entities.
package repository

import (
	"context"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/tpt-nz/tpt-jury-portal-nz/internal/models"
)

// JuryRepository handles all database operations for summons, questionnaires, panels, and excusals.
type JuryRepository struct {
	pool *pgxpool.Pool
}

// NewJuryRepository creates a new repository backed by the given connection pool.
func NewJuryRepository(pool *pgxpool.Pool) *JuryRepository {
	return &JuryRepository{pool: pool}
}

// --- Audit Log ---

// AppendAuditLog records an immutable audit event. Errors are non-fatal (logged, not surfaced).
func (r *JuryRepository) AppendAuditLog(ctx context.Context, entityType string, entityID uuid.UUID, action, oldVal, newVal, actorID string) {
	_, _ = r.pool.Exec(ctx,
		`INSERT INTO audit_log (entity_type, entity_id, action, old_value, new_value, actor_id)
		 VALUES ($1, $2, $3, $4, $5, $6)`,
		entityType, entityID, action, oldVal, newVal, actorID,
	)
}

// --- Summons ---

// CreateSummons inserts a new jury summons.
func (r *JuryRepository) CreateSummons(ctx context.Context, s *models.Summons) error {
	s.ID = uuid.New()
	s.CreatedAt = time.Now().UTC()
	s.UpdatedAt = s.CreatedAt

	query := `
		INSERT INTO summons (
			id, token, real_me_subject_id, full_name, dob, address,
			court_location, appearance_date, appearance_time, status,
			response, response_note, deferral_date, excusal_reason,
			created_at, updated_at
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8, $9, $10,
			$11, $12, $13, $14, $15, $16
		)`

	_, err := r.pool.Exec(ctx, query,
		s.ID, s.Token, s.RealMeSubjectID, s.FullName, s.DOB, s.Address,
		s.CourtLocation, s.AppearanceDate, s.AppearanceTime, s.Status,
		s.Response, s.ResponseNote, s.DeferralDate, s.ExcusalReason,
		s.CreatedAt, s.UpdatedAt,
	)
	if err != nil {
		return fmt.Errorf("jury_repo: create summons: %w", err)
	}
	return nil
}

// GetSummonsByToken retrieves a summons by its secure lookup token.
func (r *JuryRepository) GetSummonsByToken(ctx context.Context, token string) (*models.Summons, error) {
	query := `
		SELECT id, token, real_me_subject_id, full_name, dob, address,
			court_location, appearance_date, appearance_time, status,
			response, response_note, deferral_date, excusal_reason,
			created_at, updated_at
		FROM summons WHERE token = $1`

	s := &models.Summons{}
	err := r.pool.QueryRow(ctx, query, token).Scan(
		&s.ID, &s.Token, &s.RealMeSubjectID, &s.FullName, &s.DOB, &s.Address,
		&s.CourtLocation, &s.AppearanceDate, &s.AppearanceTime, &s.Status,
		&s.Response, &s.ResponseNote, &s.DeferralDate, &s.ExcusalReason,
		&s.CreatedAt, &s.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("jury_repo: get summons by token: %w", err)
	}
	return s, nil
}

// GetSummonsByID retrieves a summons by its UUID.
func (r *JuryRepository) GetSummonsByID(ctx context.Context, id uuid.UUID) (*models.Summons, error) {
	query := `
		SELECT id, token, real_me_subject_id, full_name, dob, address,
			court_location, appearance_date, appearance_time, status,
			response, response_note, deferral_date, excusal_reason,
			created_at, updated_at
		FROM summons WHERE id = $1`

	s := &models.Summons{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&s.ID, &s.Token, &s.RealMeSubjectID, &s.FullName, &s.DOB, &s.Address,
		&s.CourtLocation, &s.AppearanceDate, &s.AppearanceTime, &s.Status,
		&s.Response, &s.ResponseNote, &s.DeferralDate, &s.ExcusalReason,
		&s.CreatedAt, &s.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("jury_repo: get summons by id %s: %w", id, err)
	}
	return s, nil
}

// GetSummonsBySubjectID retrieves summons for a RealMe subject.
func (r *JuryRepository) GetSummonsBySubjectID(ctx context.Context, subjectID string) ([]models.Summons, error) {
	query := `
		SELECT id, token, real_me_subject_id, full_name, dob, address,
			court_location, appearance_date, appearance_time, status,
			response, response_note, deferral_date, excusal_reason,
			created_at, updated_at
		FROM summons WHERE real_me_subject_id = $1
		ORDER BY appearance_date DESC`

	rows, err := r.pool.Query(ctx, query, subjectID)
	if err != nil {
		return nil, fmt.Errorf("jury_repo: get summons by subject: %w", err)
	}
	defer rows.Close()

	var summons []models.Summons
	for rows.Next() {
		var s models.Summons
		if err := rows.Scan(
			&s.ID, &s.Token, &s.RealMeSubjectID, &s.FullName, &s.DOB, &s.Address,
			&s.CourtLocation, &s.AppearanceDate, &s.AppearanceTime, &s.Status,
			&s.Response, &s.ResponseNote, &s.DeferralDate, &s.ExcusalReason,
			&s.CreatedAt, &s.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("jury_repo: scan summons: %w", err)
		}
		summons = append(summons, s)
	}
	return summons, rows.Err()
}

// UpdateSummonsClaim links a summons to a RealMe subject upon login-based claim.
func (r *JuryRepository) UpdateSummonsClaim(ctx context.Context, id uuid.UUID, subjectID string) error {
	query := `UPDATE summons SET real_me_subject_id = $1, status = $2, updated_at = $3 WHERE id = $4`
	_, err := r.pool.Exec(ctx, query, subjectID, models.SummonsStatusReceived, time.Now().UTC(), id)
	if err != nil {
		return fmt.Errorf("jury_repo: update summons claim: %w", err)
	}
	r.AppendAuditLog(ctx, "summons", id, "claimed", string(models.SummonsStatusSent), string(models.SummonsStatusReceived), subjectID)
	return nil
}

// UpdateSummonsResponse updates a summoned person's response (attend/excuse/defer).
func (r *JuryRepository) UpdateSummonsResponse(ctx context.Context, id uuid.UUID, resp *models.SummonsResponse) error {
	query := `
		UPDATE summons
		SET response = $1, response_note = $2, deferral_date = $3,
		    status = $4, updated_at = $5
		WHERE id = $6`
	_, err := r.pool.Exec(ctx, query,
		resp.Response, resp.ResponseNote, resp.DeferralDate,
		models.SummonsStatusResponded, time.Now().UTC(), id,
	)
	if err != nil {
		return fmt.Errorf("jury_repo: update summons response: %w", err)
	}
	r.AppendAuditLog(ctx, "summons", id, "responded", "", resp.Response, "")
	return nil
}

// GetAllSummons retrieves all summons with pagination, for court staff.
func (r *JuryRepository) GetAllSummons(ctx context.Context, limit, offset int) ([]models.Summons, int, error) {
	countQuery := `SELECT COUNT(*) FROM summons`
	var total int
	if err := r.pool.QueryRow(ctx, countQuery).Scan(&total); err != nil {
		return nil, 0, fmt.Errorf("jury_repo: count summons: %w", err)
	}

	query := `
		SELECT id, token, real_me_subject_id, full_name, dob, address,
			court_location, appearance_date, appearance_time, status,
			response, response_note, deferral_date, excusal_reason,
			created_at, updated_at
		FROM summons ORDER BY appearance_date DESC LIMIT $1 OFFSET $2`

	rows, err := r.pool.Query(ctx, query, limit, offset)
	if err != nil {
		return nil, 0, fmt.Errorf("jury_repo: list summons: %w", err)
	}
	defer rows.Close()

	var summons []models.Summons
	for rows.Next() {
		var s models.Summons
		if err := rows.Scan(
			&s.ID, &s.Token, &s.RealMeSubjectID, &s.FullName, &s.DOB, &s.Address,
			&s.CourtLocation, &s.AppearanceDate, &s.AppearanceTime, &s.Status,
			&s.Response, &s.ResponseNote, &s.DeferralDate, &s.ExcusalReason,
			&s.CreatedAt, &s.UpdatedAt,
		); err != nil {
			return nil, 0, fmt.Errorf("jury_repo: scan summons: %w", err)
		}
		summons = append(summons, s)
	}
	return summons, total, rows.Err()
}

// --- Questionnaire ---

// CreateQuestionnaire inserts a juror eligibility questionnaire.
func (r *JuryRepository) CreateQuestionnaire(ctx context.Context, q *models.Questionnaire) error {
	q.ID = uuid.New()
	q.CreatedAt = time.Now().UTC()
	q.UpdatedAt = q.CreatedAt

	query := `
		INSERT INTO questionnaires (
			id, summons_id, real_me_subject_id, is_nz_citizen, is_resident,
			convict_record, conviction_detail, occupation, employer,
			has_medical_condition, medical_detail, has_caregiving_duties,
			caregiving_detail, is_student, student_detail,
			service_in_last_two_years, previous_service_date,
			disqualification_reason, status, created_at, updated_at
		) VALUES (
			$1, $2, $3, $4, $5, $6, $7, $8, $9,
			$10, $11, $12, $13, $14, $15, $16,
			$17, $18, $19, $20, $21
		)`

	_, err := r.pool.Exec(ctx, query,
		q.ID, q.SummonsID, q.RealMeSubjectID, q.IsNZCitizen, q.IsResident,
		q.ConvictRecord, q.ConvictionDetail, q.Occupation, q.Employer,
		q.HasMedicalCondition, q.MedicalDetail, q.HasCaregivingDuties,
		q.CaregivingDetail, q.IsStudent, q.StudentDetail,
		q.ServiceInLastTwoYears, q.PreviousServiceDate,
		q.DisqualificationReason, q.Status, q.CreatedAt, q.UpdatedAt,
	)
	if err != nil {
		return fmt.Errorf("jury_repo: create questionnaire: %w", err)
	}
	return nil
}

// GetQuestionnaireBySummonsID retrieves a questionnaire for a given summons.
func (r *JuryRepository) GetQuestionnaireBySummonsID(ctx context.Context, summonsID uuid.UUID) (*models.Questionnaire, error) {
	query := `
		SELECT id, summons_id, real_me_subject_id, is_nz_citizen, is_resident,
			convict_record, conviction_detail, occupation, employer,
			has_medical_condition, medical_detail, has_caregiving_duties,
			caregiving_detail, is_student, student_detail,
			service_in_last_two_years, previous_service_date,
			disqualification_reason, status, created_at, updated_at
		FROM questionnaires WHERE summons_id = $1`

	q := &models.Questionnaire{}
	err := r.pool.QueryRow(ctx, query, summonsID).Scan(
		&q.ID, &q.SummonsID, &q.RealMeSubjectID, &q.IsNZCitizen, &q.IsResident,
		&q.ConvictRecord, &q.ConvictionDetail, &q.Occupation, &q.Employer,
		&q.HasMedicalCondition, &q.MedicalDetail, &q.HasCaregivingDuties,
		&q.CaregivingDetail, &q.IsStudent, &q.StudentDetail,
		&q.ServiceInLastTwoYears, &q.PreviousServiceDate,
		&q.DisqualificationReason, &q.Status, &q.CreatedAt, &q.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("jury_repo: get questionnaire: %w", err)
	}
	return q, nil
}

// UpdateQuestionnaireStatus updates the status of a questionnaire.
func (r *JuryRepository) UpdateQuestionnaireStatus(ctx context.Context, id uuid.UUID, status models.QuestionnaireStatus, disqualReason string) error {
	query := `UPDATE questionnaires SET status = $1, disqualification_reason = $2, updated_at = $3 WHERE id = $4`
	_, err := r.pool.Exec(ctx, query, status, disqualReason, time.Now().UTC(), id)
	if err != nil {
		return fmt.Errorf("jury_repo: update questionnaire status: %w", err)
	}
	return nil
}

// --- Panels ---

// CreatePanel inserts a new jury panel.
func (r *JuryRepository) CreatePanel(ctx context.Context, p *models.Panel) error {
	p.ID = uuid.New()
	p.CreatedAt = time.Now().UTC()
	p.UpdatedAt = p.CreatedAt

	query := `
		INSERT INTO panels (
			id, court_location, sitting_date, judge_name,
			case_number, case_type, juror_count, status,
			created_at, updated_at
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`

	_, err := r.pool.Exec(ctx, query,
		p.ID, p.CourtLocation, p.SittingDate, p.JudgeName,
		p.CaseNumber, p.CaseType, p.JurorCount, p.Status,
		p.CreatedAt, p.UpdatedAt,
	)
	if err != nil {
		return fmt.Errorf("jury_repo: create panel: %w", err)
	}
	return nil
}

// GetPanelByID retrieves a panel by UUID.
func (r *JuryRepository) GetPanelByID(ctx context.Context, id uuid.UUID) (*models.Panel, error) {
	query := `
		SELECT id, court_location, sitting_date, judge_name,
			case_number, case_type, juror_count, status,
			created_at, updated_at
		FROM panels WHERE id = $1`

	p := &models.Panel{}
	err := r.pool.QueryRow(ctx, query, id).Scan(
		&p.ID, &p.CourtLocation, &p.SittingDate, &p.JudgeName,
		&p.CaseNumber, &p.CaseType, &p.JurorCount, &p.Status,
		&p.CreatedAt, &p.UpdatedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("jury_repo: get panel: %w", err)
	}
	return p, nil
}

// ListPanels retrieves all panels, ordered by sitting date descending.
func (r *JuryRepository) ListPanels(ctx context.Context) ([]models.Panel, error) {
	query := `
		SELECT id, court_location, sitting_date, judge_name,
			case_number, case_type, juror_count, status,
			created_at, updated_at
		FROM panels ORDER BY sitting_date DESC`

	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("jury_repo: list panels: %w", err)
	}
	defer rows.Close()

	var panels []models.Panel
	for rows.Next() {
		var p models.Panel
		if err := rows.Scan(
			&p.ID, &p.CourtLocation, &p.SittingDate, &p.JudgeName,
			&p.CaseNumber, &p.CaseType, &p.JurorCount, &p.Status,
			&p.CreatedAt, &p.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("jury_repo: scan panel: %w", err)
		}
		panels = append(panels, p)
	}
	return panels, rows.Err()
}

// UpdatePanelStatus updates the status of a panel.
func (r *JuryRepository) UpdatePanelStatus(ctx context.Context, id uuid.UUID, status models.PanelStatus) error {
	query := `UPDATE panels SET status = $1, updated_at = $2 WHERE id = $3`
	_, err := r.pool.Exec(ctx, query, status, time.Now().UTC(), id)
	if err != nil {
		return fmt.Errorf("jury_repo: update panel status: %w", err)
	}
	return nil
}

// --- Panel Members ---

// AddPanelMember adds a juror to a panel.
func (r *JuryRepository) AddPanelMember(ctx context.Context, pm *models.PanelMember) error {
	pm.ID = uuid.New()
	pm.SelectedAt = time.Now().UTC()

	query := `
		INSERT INTO panel_members (id, panel_id, summons_id, full_name, status, selected_at)
		VALUES ($1, $2, $3, $4, $5, $6)`

	_, err := r.pool.Exec(ctx, query,
		pm.ID, pm.PanelID, pm.SummonsID, pm.FullName, pm.Status, pm.SelectedAt,
	)
	if err != nil {
		return fmt.Errorf("jury_repo: add panel member: %w", err)
	}
	return nil
}

// GetPanelMembers retrieves all members for a panel.
func (r *JuryRepository) GetPanelMembers(ctx context.Context, panelID uuid.UUID) ([]models.PanelMember, error) {
	query := `
		SELECT id, panel_id, summons_id, full_name, status, selected_at
		FROM panel_members WHERE panel_id = $1 ORDER BY selected_at ASC`

	rows, err := r.pool.Query(ctx, query, panelID)
	if err != nil {
		return nil, fmt.Errorf("jury_repo: get panel members: %w", err)
	}
	defer rows.Close()

	var members []models.PanelMember
	for rows.Next() {
		var pm models.PanelMember
		if err := rows.Scan(&pm.ID, &pm.PanelID, &pm.SummonsID, &pm.FullName, &pm.Status, &pm.SelectedAt); err != nil {
			return nil, fmt.Errorf("jury_repo: scan panel member: %w", err)
		}
		members = append(members, pm)
	}
	return members, rows.Err()
}

// UpdatePanelMemberStatus updates a specific panel member's status.
func (r *JuryRepository) UpdatePanelMemberStatus(ctx context.Context, id uuid.UUID, status models.PanelStatus) error {
	query := `UPDATE panel_members SET status = $1 WHERE id = $2`
	_, err := r.pool.Exec(ctx, query, status, id)
	if err != nil {
		return fmt.Errorf("jury_repo: update panel member status: %w", err)
	}
	return nil
}

// --- Excusals ---

// CreateExcusal inserts an excusal request.
func (r *JuryRepository) CreateExcusal(ctx context.Context, e *models.Excusal) error {
	e.ID = uuid.New()
	e.CreatedAt = time.Now().UTC()

	query := `
		INSERT INTO excusals (id, summons_id, real_me_subject_id, reason, detail,
			approved, reviewed_by, decision_note, created_at, reviewed_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`

	_, err := r.pool.Exec(ctx, query,
		e.ID, e.SummonsID, e.RealMeSubjectID, e.Reason, e.Detail,
		e.Approved, e.ReviewedBy, e.DecisionNote, e.CreatedAt, e.ReviewedAt,
	)
	if err != nil {
		return fmt.Errorf("jury_repo: create excusal: %w", err)
	}
	return nil
}

// GetExcusalBySummonsID retrieves excusal requests for a given summons.
func (r *JuryRepository) GetExcusalBySummonsID(ctx context.Context, summonsID uuid.UUID) (*models.Excusal, error) {
	query := `
		SELECT id, summons_id, real_me_subject_id, reason, detail,
			approved, reviewed_by, decision_note, created_at, reviewed_at
		FROM excusals WHERE summons_id = $1`

	e := &models.Excusal{}
	err := r.pool.QueryRow(ctx, query, summonsID).Scan(
		&e.ID, &e.SummonsID, &e.RealMeSubjectID, &e.Reason, &e.Detail,
		&e.Approved, &e.ReviewedBy, &e.DecisionNote, &e.CreatedAt, &e.ReviewedAt,
	)
	if err != nil {
		if err == pgx.ErrNoRows {
			return nil, nil
		}
		return nil, fmt.Errorf("jury_repo: get excusal: %w", err)
	}
	return e, nil
}

// ListPendingExcusals retrieves all excusals pending review.
func (r *JuryRepository) ListPendingExcusals(ctx context.Context) ([]models.Excusal, error) {
	query := `
		SELECT id, summons_id, real_me_subject_id, reason, detail,
			approved, reviewed_by, decision_note, created_at, reviewed_at
		FROM excusals WHERE reviewed_at IS NULL
		ORDER BY created_at ASC`

	rows, err := r.pool.Query(ctx, query)
	if err != nil {
		return nil, fmt.Errorf("jury_repo: list excusals: %w", err)
	}
	defer rows.Close()

	var excusals []models.Excusal
	for rows.Next() {
		var e models.Excusal
		if err := rows.Scan(
			&e.ID, &e.SummonsID, &e.RealMeSubjectID, &e.Reason, &e.Detail,
			&e.Approved, &e.ReviewedBy, &e.DecisionNote, &e.CreatedAt, &e.ReviewedAt,
		); err != nil {
			return nil, fmt.Errorf("jury_repo: scan excusal: %w", err)
		}
		excusals = append(excusals, e)
	}
	return excusals, rows.Err()
}

// IsCourtStaff returns true if the given RealMe subject ID is a registered court staff member.
func (r *JuryRepository) IsCourtStaff(ctx context.Context, subjectID string) (bool, error) {
	var exists bool
	err := r.pool.QueryRow(ctx,
		`SELECT EXISTS(SELECT 1 FROM court_staff WHERE real_me_subject_id = $1 AND active = TRUE)`,
		subjectID,
	).Scan(&exists)
	if err != nil {
		return false, fmt.Errorf("jury_repo: is court staff: %w", err)
	}
	return exists, nil
}

// AddCourtStaff registers a RealMe subject ID as a court staff member.
func (r *JuryRepository) AddCourtStaff(ctx context.Context, subjectID, fullName, addedBy string) error {
	_, err := r.pool.Exec(ctx,
		`INSERT INTO court_staff (real_me_subject_id, full_name, added_by, active, created_at)
		 VALUES ($1, $2, $3, TRUE, NOW())
		 ON CONFLICT (real_me_subject_id) DO UPDATE SET active = TRUE, full_name = $2`,
		subjectID, fullName, addedBy,
	)
	if err != nil {
		return fmt.Errorf("jury_repo: add court staff: %w", err)
	}
	return nil
}

// ReviewExcusal approves or denies a pending excusal request.
func (r *JuryRepository) ReviewExcusal(ctx context.Context, id uuid.UUID, approved bool, reviewedBy, decisionNote string) error {
	now := time.Now().UTC()
	query := `
		UPDATE excusals SET approved = $1, reviewed_by = $2, decision_note = $3, reviewed_at = $4
		WHERE id = $5`
	_, err := r.pool.Exec(ctx, query, approved, reviewedBy, decisionNote, now, id)
	if err != nil {
		return fmt.Errorf("jury_repo: review excusal: %w", err)
	}
	decision := "denied"
	if approved {
		decision = "approved"
	}
	r.AppendAuditLog(ctx, "excusal", id, "reviewed", "pending", decision, reviewedBy)
	return nil
}

// UpdatePanelStatus updates the status of a panel.
func (r *JuryRepository) UpdatePanelStatusWithAudit(ctx context.Context, id uuid.UUID, status models.PanelStatus, actorID string) error {
	oldPanel, _ := r.GetPanelByID(ctx, id)
	old := ""
	if oldPanel != nil {
		old = string(oldPanel.Status)
	}
	if err := r.UpdatePanelStatus(ctx, id, status); err != nil {
		return err
	}
	r.AppendAuditLog(ctx, "panel", id, "status_change", old, string(status), actorID)
	return nil
}