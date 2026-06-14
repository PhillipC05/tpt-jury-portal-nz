"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import EligibilityForm, { EligibilityFormData } from "../../components/EligibilityForm";

export default function QuestionnairePage() {
  const searchParams = useSearchParams();
  const [summonsId, setSummonsId] = useState(searchParams.get("summonsId") ?? "");
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<{ status: string; disqualificationReason?: string } | null>(null);
  const [error, setError] = useState("");

  // Keep summonsId in sync if the query param changes (e.g. navigating back)
  useEffect(() => {
    const id = searchParams.get("summonsId");
    if (id) setSummonsId(id);
  }, [searchParams]);

  const handleSubmit = async (data: EligibilityFormData) => {
    setError("");

    if (!summonsId) {
      setError("Please enter your summons ID");
      return;
    }

    try {
      const csrfToken = getCsrfToken();
      const res = await fetch(
        `${getApiUrl()}/summons/${encodeURIComponent(summonsId)}/questionnaire`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
          credentials: "include",
          body: JSON.stringify(data),
        }
      );

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to submit questionnaire");
      }

      const resultData = await res.json();
      setResult(resultData);
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Submission failed");
    }
  };

  return (
    <div>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.25rem" }}>
        Juror Eligibility Questionnaire
      </h1>
      <p style={{ color: "#4a5568", marginBottom: "1.5rem" }}>
        Complete this questionnaire to verify your eligibility for jury service
        under the NZ Jury Act 1981.
      </p>

      {!submitted && (
        <div style={{ marginBottom: "1.5rem" }}>
          <label style={{ fontWeight: 600, display: "block", marginBottom: "0.25rem" }}>
            Summons ID
          </label>
          {summonsId ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <code style={{ padding: "0.4rem 0.75rem", background: "#edf2f7", borderRadius: "4px", fontSize: "0.875rem" }}>
                {summonsId}
              </code>
              <button
                onClick={() => setSummonsId("")}
                style={{ background: "none", border: "none", color: "#718096", cursor: "pointer", fontSize: "0.875rem", textDecoration: "underline" }}
              >
                Change
              </button>
            </div>
          ) : (
            <input
              type="text"
              value={summonsId}
              onChange={(e) => setSummonsId(e.target.value)}
              placeholder="Paste the UUID from your summons"
              style={{
                width: "100%",
                maxWidth: "420px",
                padding: "0.5rem 0.75rem",
                border: "1px solid #cbd5e0",
                borderRadius: "4px",
                boxSizing: "border-box",
              }}
            />
          )}
        </div>
      )}

      {error && (
        <p style={{ color: "#e53e3e", marginBottom: "1rem" }}>{error}</p>
      )}

      <EligibilityForm
        summonsId={summonsId}
        onSubmit={handleSubmit}
        submitted={submitted}
        disqualified={result?.status === "disqualified"}
        disqualificationReason={result?.disqualificationReason}
      />

      {submitted && (
        <div style={{ marginTop: "1.5rem" }}>
          <a href="/summons/my" style={{ color: "#2b6cb0", textDecoration: "underline" }}>
            ← Back to My Summons
          </a>
        </div>
      )}
    </div>
  );
}

function getCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/tpt-csrf=([^;]+)/);
  return match ? match[1] : "";
}

function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8082";
}
