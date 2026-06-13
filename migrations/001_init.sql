-- 001_init.sql
-- Secure Jury Duty Portal - Database Schema

BEGIN;

CREATE SCHEMA IF NOT EXISTS jury_portal;
SET search_path TO jury_portal;

-- Summons: digital jury summonses issued to citizens
CREATE TABLE IF NOT EXISTS summons (
    id                UUID PRIMARY KEY,
    token             TEXT NOT NULL UNIQUE,
    real_me_subject_id TEXT NOT NULL DEFAULT '',
    full_name         TEXT NOT NULL,
    dob               TEXT NOT NULL,              -- YYYY-MM-DD
    address           TEXT NOT NULL DEFAULT '',
    court_location    TEXT NOT NULL,
    appearance_date   TIMESTAMPTZ NOT NULL,
    appearance_time   TEXT NOT NULL DEFAULT '09:00',
    status            TEXT NOT NULL DEFAULT 'sent',
    response          TEXT NOT NULL DEFAULT '',
    response_note     TEXT NOT NULL DEFAULT '',
    deferral_date     TIMESTAMPTZ,
    excusal_reason    TEXT NOT NULL DEFAULT '',
    created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS summons_token_idx ON summons(token);
CREATE INDEX IF NOT EXISTS summons_subject_idx ON summons(real_me_subject_id);
CREATE INDEX IF NOT EXISTS summons_status_idx ON summons(status);
CREATE INDEX IF NOT EXISTS summons_court_location_idx ON summons(court_location);

-- Questionnaires: juror eligibility self-assessments
CREATE TABLE IF NOT EXISTS questionnaires (
    id                    UUID PRIMARY KEY,
    summons_id            UUID NOT NULL REFERENCES summons(id) ON DELETE CASCADE,
    real_me_subject_id    TEXT NOT NULL,
    is_nz_citizen         BOOLEAN NOT NULL DEFAULT FALSE,
    is_resident           BOOLEAN NOT NULL DEFAULT FALSE,
    convict_record        TEXT NOT NULL DEFAULT 'none',  -- 'none', 'minor', 'serious'
    conviction_detail     TEXT NOT NULL DEFAULT '',
    occupation            TEXT NOT NULL DEFAULT '',
    employer              TEXT NOT NULL DEFAULT '',
    has_medical_condition BOOLEAN NOT NULL DEFAULT FALSE,
    medical_detail        TEXT NOT NULL DEFAULT '',
    has_caregiving_duties BOOLEAN NOT NULL DEFAULT FALSE,
    caregiving_detail     TEXT NOT NULL DEFAULT '',
    is_student            BOOLEAN NOT NULL DEFAULT FALSE,
    student_detail        TEXT NOT NULL DEFAULT '',
    service_in_last_two_years BOOLEAN NOT NULL DEFAULT FALSE,
    previous_service_date TIMESTAMPTZ,
    disqualification_reason TEXT NOT NULL DEFAULT '',
    status                TEXT NOT NULL DEFAULT 'pending',  -- 'pending', 'completed', 'disqualified'
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS questionnaires_summons_idx ON questionnaires(summons_id);
CREATE INDEX IF NOT EXISTS questionnaires_subject_idx ON questionnaires(real_me_subject_id);
CREATE INDEX IF NOT EXISTS questionnaires_status_idx ON questionnaires(status);

-- Panels: jury panels for court sittings
CREATE TABLE IF NOT EXISTS panels (
    id              UUID PRIMARY KEY,
    court_location  TEXT NOT NULL,
    sitting_date    TIMESTAMPTZ NOT NULL,
    judge_name      TEXT NOT NULL DEFAULT '',
    case_number     TEXT NOT NULL,
    case_type       TEXT NOT NULL DEFAULT 'criminal',  -- 'criminal', 'civil', 'family'
    juror_count     INT NOT NULL DEFAULT 12,
    status          TEXT NOT NULL DEFAULT 'pending',   -- 'pending', 'seated', 'standby', 'dismissed'
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS panels_court_location_idx ON panels(court_location);
CREATE INDEX IF NOT EXISTS panels_sitting_date_idx ON panels(sitting_date);
CREATE INDEX IF NOT EXISTS panels_status_idx ON panels(status);

-- Panel Members: links summoned jurors to panels
CREATE TABLE IF NOT EXISTS panel_members (
    id          UUID PRIMARY KEY,
    panel_id    UUID NOT NULL REFERENCES panels(id) ON DELETE CASCADE,
    summons_id  UUID NOT NULL REFERENCES summons(id) ON DELETE CASCADE,
    full_name   TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'pending',  -- 'pending', 'seated', 'standby', 'dismissed'
    selected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS panel_members_panel_idx ON panel_members(panel_id);
CREATE INDEX IF NOT EXISTS panel_members_summons_idx ON panel_members(summons_id);

-- Excusals: excusal requests from summoned jurors
CREATE TABLE IF NOT EXISTS excusals (
    id              UUID PRIMARY KEY,
    summons_id      UUID NOT NULL REFERENCES summons(id) ON DELETE CASCADE,
    real_me_subject_id TEXT NOT NULL,
    reason          TEXT NOT NULL,   -- 'medical', 'hardship', 'employment', 'caregiving', 'student', 'other'
    detail          TEXT NOT NULL DEFAULT '',
    approved        BOOLEAN NOT NULL DEFAULT FALSE,
    reviewed_by     TEXT NOT NULL DEFAULT '',
    decision_note   TEXT NOT NULL DEFAULT '',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at     TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS excusals_summons_idx ON excusals(summons_id);
CREATE INDEX IF NOT EXISTS excusals_reviewed_idx ON excusals(reviewed_at);

-- Court Staff: RealMe subjects authorised to use court staff endpoints
CREATE TABLE IF NOT EXISTS court_staff (
    real_me_subject_id TEXT PRIMARY KEY,
    full_name          TEXT NOT NULL DEFAULT '',
    added_by           TEXT NOT NULL DEFAULT '',
    active             BOOLEAN NOT NULL DEFAULT TRUE,
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Audit Log: immutable record of every status change for legal compliance
CREATE TABLE IF NOT EXISTS audit_log (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type TEXT NOT NULL,  -- 'summons', 'questionnaire', 'excusal', 'panel', 'panel_member'
    entity_id   UUID NOT NULL,
    action      TEXT NOT NULL,  -- e.g. 'status_change', 'claimed', 'responded', 'excusal_reviewed'
    old_value   TEXT NOT NULL DEFAULT '',
    new_value   TEXT NOT NULL DEFAULT '',
    actor_id    TEXT NOT NULL DEFAULT '',  -- RealMe FLT of the actor, or 'system'
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_log_entity_idx ON audit_log(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS audit_log_created_idx ON audit_log(created_at DESC);

COMMIT;
