"use client";

import React, { useState } from "react";

export interface EligibilityFormData {
  isNzCitizen: boolean;
  isResident: boolean;
  convictRecord: string;
  convictionDetail: string;
  occupation: string;
  employer: string;
  hasMedicalCondition: boolean;
  medicalDetail: string;
  hasCaregivingDuties: boolean;
  caregivingDetail: string;
  isStudent: boolean;
  studentDetail: string;
}

export default function EligibilityForm({
  summonsId,
  onSubmit,
  submitted,
  disqualified,
  disqualificationReason,
}: {
  summonsId: string;
  onSubmit: (data: EligibilityFormData) => Promise<void> | void;
  submitted: boolean;
  disqualified?: boolean;
  disqualificationReason?: string;
}) {
  const [form, setForm] = useState<EligibilityFormData>({
    isNzCitizen: false,
    isResident: false,
    convictRecord: "none",
    convictionDetail: "",
    occupation: "",
    employer: "",
    hasMedicalCondition: false,
    medicalDetail: "",
    hasCaregivingDuties: false,
    caregivingDetail: "",
    isStudent: false,
    studentDetail: "",
  });
  const [showAdditional, setShowAdditional] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(form);
  };

  if (submitted) {
    return (
      <div
        style={{
          padding: "1.5rem",
          background: disqualified ? "#fff5f5" : "#f0fff4",
          border: `1px solid ${disqualified ? "#fc8181" : "#68d391"}`,
          borderRadius: "8px",
        }}
      >
        <h3 style={{ margin: "0 0 0.5rem", color: disqualified ? "#c53030" : "#276749" }}>
          {disqualified ? "Disqualified" : "Questionnaire Submitted"}
        </h3>
        {disqualificationReason && (
          <p style={{ color: "#c53030", margin: 0 }}>
            Reason: {disqualificationReason}
          </p>
        )}
        {!disqualified && (
          <p style={{ color: "#276749", margin: 0 }}>
            You have been found eligible for jury service. Thank you for completing the questionnaire.
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <div
        style={{
          background: "#fffaf0",
          border: "1px solid #fbd38d",
          borderRadius: "8px",
          padding: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <p style={{ margin: 0, fontSize: "0.875rem" }}>
          <strong>Important:</strong> Your answers will be assessed against the
          eligibility criteria outlined in the NZ Jury Act 1981. You must be a
          New Zealand citizen or resident and not have certain criminal convictions.
          All answers are given under penalty of law.
        </p>
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <h3 style={{ margin: "0 0 1rem", fontSize: "1rem" }}>Eligibility Requirements</h3>

        <div style={{ marginBottom: "0.75rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={form.isNzCitizen}
              onChange={(e) => setForm({ ...form, isNzCitizen: e.target.checked })}
            />
            I am a New Zealand citizen
          </label>
        </div>

        <div style={{ marginBottom: "0.75rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <input
              type="checkbox"
              checked={form.isResident}
              onChange={(e) => setForm({ ...form, isResident: e.target.checked })}
            />
            I am a New Zealand resident (holds a residence class visa)
          </label>
        </div>

        <div style={{ marginBottom: "0.75rem" }}>
          <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600, fontSize: "0.875rem" }}>
            Criminal Convictions
          </label>
          <select
            value={form.convictRecord}
            onChange={(e) => setForm({ ...form, convictRecord: e.target.value })}
            style={{
              width: "100%",
              padding: "0.5rem",
              border: "1px solid #cbd5e0",
              borderRadius: "4px",
            }}
          >
            <option value="none">No criminal convictions</option>
            <option value="minor">Minor convictions (less than 3 years imprisonment)</option>
            <option value="serious">Serious convictions (3+ years imprisonment)</option>
          </select>
        </div>

        {form.convictRecord !== "none" && (
          <div style={{ marginBottom: "0.75rem" }}>
            <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600, fontSize: "0.875rem" }}>
              Please provide details:
            </label>
            <textarea
              value={form.convictionDetail}
              onChange={(e) => setForm({ ...form, convictionDetail: e.target.value })}
              style={{
                width: "100%",
                padding: "0.5rem",
                border: "1px solid #cbd5e0",
                borderRadius: "4px",
                minHeight: "60px",
              }}
            />
          </div>
        )}
      </div>

      <div style={{ marginBottom: "1rem" }}>
        <button
          type="button"
          onClick={() => setShowAdditional(!showAdditional)}
          style={{
            background: "none",
            border: "1px solid #2b6cb0",
            padding: "0.5rem 1rem",
            borderRadius: "4px",
            color: "#2b6cb0",
            cursor: "pointer",
            fontSize: "0.875rem",
          }}
        >
          {showAdditional ? "Hide" : "Show"} Additional Questions
        </button>
      </div>

      {showAdditional && (
        <div style={{ marginBottom: "1.5rem" }}>
          <h3 style={{ margin: "0 0 1rem", fontSize: "1rem" }}>
            Additional Information
          </h3>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.75rem" }}>
            <div>
              <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600, fontSize: "0.875rem" }}>
                Occupation
              </label>
              <input
                type="text"
                value={form.occupation}
                onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: "1px solid #cbd5e0",
                  borderRadius: "4px",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: "0.25rem", fontWeight: 600, fontSize: "0.875rem" }}>
                Employer
              </label>
              <input
                type="text"
                value={form.employer}
                onChange={(e) => setForm({ ...form, employer: e.target.value })}
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: "1px solid #cbd5e0",
                  borderRadius: "4px",
                  boxSizing: "border-box",
                }}
              />
            </div>
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                checked={form.hasMedicalCondition}
                onChange={(e) => setForm({ ...form, hasMedicalCondition: e.target.checked })}
              />
              I have a medical condition that may affect jury service
            </label>
            {form.hasMedicalCondition && (
              <textarea
                value={form.medicalDetail}
                onChange={(e) => setForm({ ...form, medicalDetail: e.target.value })}
                placeholder="Please describe your medical condition..."
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: "1px solid #cbd5e0",
                  borderRadius: "4px",
                  minHeight: "60px",
                  marginTop: "0.5rem",
                  boxSizing: "border-box",
                }}
              />
            )}
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                checked={form.hasCaregivingDuties}
                onChange={(e) => setForm({ ...form, hasCaregivingDuties: e.target.checked })}
              />
              I have caregiving duties that may prevent jury service
            </label>
            {form.hasCaregivingDuties && (
              <textarea
                value={form.caregivingDetail}
                onChange={(e) => setForm({ ...form, caregivingDetail: e.target.value })}
                placeholder="Please describe your caregiving responsibilities..."
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: "1px solid #cbd5e0",
                  borderRadius: "4px",
                  minHeight: "60px",
                  marginTop: "0.5rem",
                  boxSizing: "border-box",
                }}
              />
            )}
          </div>

          <div style={{ marginBottom: "0.75rem" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <input
                type="checkbox"
                checked={form.isStudent}
                onChange={(e) => setForm({ ...form, isStudent: e.target.checked })}
              />
              I am a student
            </label>
            {form.isStudent && (
              <input
                type="text"
                value={form.studentDetail}
                onChange={(e) => setForm({ ...form, studentDetail: e.target.value })}
                placeholder="Institution and course details..."
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: "1px solid #cbd5e0",
                  borderRadius: "4px",
                  marginTop: "0.5rem",
                  boxSizing: "border-box",
                }}
              />
            )}
          </div>
        </div>
      )}

      <button
        type="submit"
        style={{
          width: "100%",
          padding: "0.75rem",
          background: "#2b6cb0",
          color: "white",
          border: "none",
          borderRadius: "4px",
          fontSize: "1rem",
          cursor: "pointer",
        }}
      >
        Submit Questionnaire
      </button>
    </form>
  );
}