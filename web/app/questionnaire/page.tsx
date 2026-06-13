"use client";

import React, { useState } from "react";
import EligibilityForm from "../../components/EligibilityForm";

export default function QuestionnairePage() {
  const [summonsId, setSummonsId] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");

  const handleSubmit = async (data: Record<string, unknown>) => {
    setError("");

    if (!summonsId) {
      setError("Please enter your summons ID");
      return;
    }

    try {
      const res = await fetch(
        `${getApiUrl()}/summons/${encodeURIComponent(summonsId)}/questionnaire`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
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
      <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>
        Juror Eligibility Questionnaire
      </h1>
      <p style={{ color: "#4a5568", marginBottom: "1.5rem" }}>
        Complete this questionnaire to verify your eligibility for jury service
        under the NZ Jury Act 1981.
      </p>

      {!submitted && (
        <div style={{ marginBottom: "1.5rem" }}>
          <label
            style={{
              fontWeight: 600,
              display: "block",
              marginBottom: "0.25rem",
            }}
          >
            Your Summons ID
          </label>
          <input
            type="text"
            value={summonsId}
            onChange={(e) => setSummonsId(e.target.value)}
            placeholder="Enter the ID from your summons"
            style={{
              width: "100%",
              maxWidth: "400px",
              padding: "0.5rem",
              border: "1px solid #cbd5e0",
              borderRadius: "4px",
              boxSizing: "border-box",
            }}
          />
        </div>
      )}

      {error && (
        <p style={{ color: "#e53e3e", marginBottom: "1rem" }}>{error}</p>
      )}

      <EligibilityForm
        summonsId={summonsId}
        onSubmit={handleSubmit as any}
        submitted={submitted}
        disqualified={result?.status === "disqualified"}
        disqualificationReason={result?.disqualificationReason as string}
      />

      {submitted && (
        <div style={{ marginTop: "1.5rem" }}>
          <a
            href="/"
            style={{ color: "#2b6cb0", textDecoration: "underline" }}
          >
            &larr; Back to Home
          </a>
        </div>
      )}
    </div>
  );
}

function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8082";
}