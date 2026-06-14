"use client";

import React, { useState, useEffect } from "react";
import SummonsCard from "../../../components/SummonsCard";

interface SummonsData {
  id: string;
  token: string;
  fullName: string;
  dob: string;
  address: string;
  courtLocation: string;
  appearanceDate: string;
  appearanceTime: string;
  status: string;
  response: string;
  responseNote: string;
}

export default function MySummonsPage() {
  const [summonsList, setSummonsList] = useState<SummonsData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    fetchMySummons();
  }, []);

  const fetchMySummons = async () => {
    try {
      const res = await fetch(`${getApiUrl()}/summons/my`, {
        credentials: "include",
      });
      if (res.status === 401 || res.status === 302) {
        window.location.href = "/auth/login";
        return;
      }
      if (!res.ok) throw new Error("Failed to load summons");
      const data = await res.json();
      setSummonsList(Array.isArray(data) ? data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load summons");
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async (summonsId: string, response: string, note: string, deferralDate?: string) => {
    setActionError("");
    try {
      const body: Record<string, unknown> = { response, responseNote: note };
      if (response === "defer" && deferralDate) {
        body.deferralDate = new Date(deferralDate).toISOString();
      }
      const csrfToken = getCsrfToken();
      const res = await fetch(`${getApiUrl()}/summons/${summonsId}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        credentials: "include",
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to record response");
      }
      await fetchMySummons();
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Action failed");
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "2rem", textAlign: "center", color: "#718096" }}>
        Loading your summons…
      </div>
    );
  }

  return (
    <div>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "0.25rem" }}>My Summons</h1>
      <p style={{ color: "#718096", fontSize: "0.875rem", marginBottom: "1.5rem" }}>
        All jury summonses linked to your RealMe identity.
      </p>

      {error && (
        <div style={{ padding: "1rem", background: "#fff5f5", border: "1px solid #fc8181", borderRadius: "8px", marginBottom: "1rem" }}>
          <p style={{ color: "#c53030", margin: 0 }}>{error}</p>
          <a href="/auth/login" style={{ color: "#c53030", fontSize: "0.875rem" }}>
            Log in again →
          </a>
        </div>
      )}

      {actionError && (
        <p style={{ color: "#e53e3e", marginBottom: "1rem" }}>{actionError}</p>
      )}

      {!error && summonsList.length === 0 && (
        <div style={{ padding: "2rem", background: "#f7fafc", borderRadius: "8px", textAlign: "center" }}>
          <p style={{ color: "#718096", margin: "0 0 1rem" }}>No summons found for your identity.</p>
          <p style={{ color: "#718096", fontSize: "0.875rem", margin: 0 }}>
            If you received a physical summons letter, go to the{" "}
            <a href="/" style={{ color: "#2b6cb0" }}>home page</a> to look it up by token.
          </p>
        </div>
      )}

      {summonsList.map((summons) => (
        <RespondableSummonsCard
          key={summons.id}
          summons={summons}
          onRespond={handleRespond}
        />
      ))}

      <div style={{ marginTop: "2rem" }}>
        <a href="/" style={{ color: "#2b6cb0", textDecoration: "underline" }}>
          ← Back to Home
        </a>
      </div>
    </div>
  );
}

function RespondableSummonsCard({
  summons,
  onRespond,
}: {
  summons: SummonsData;
  onRespond: (id: string, response: string, note: string, deferralDate?: string) => Promise<void>;
}) {
  const [showDeferPicker, setShowDeferPicker] = useState(false);
  const [deferralDate, setDeferralDate] = useState("");
  const [note, setNote] = useState("");

  const isClaimed = !!summons.status && summons.status !== "sent";

  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <SummonsCard
        summons={summons}
        claimed={isClaimed}
        onRespond={
          summons.status === "received"
            ? (response: string) => {
                if (response === "defer") {
                  setShowDeferPicker(true);
                } else {
                  onRespond(summons.id, response, note);
                }
              }
            : undefined
        }
      />

      {showDeferPicker && (
        <div
          style={{
            padding: "1rem",
            background: "#ebf8ff",
            border: "1px solid #90cdf4",
            borderRadius: "8px",
            marginTop: "-0.5rem",
          }}
        >
          <p style={{ margin: "0 0 0.75rem", fontWeight: 600, fontSize: "0.875rem" }}>
            Request Deferral — Choose a new date
          </p>
          <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.25rem" }}>
            Preferred deferral date
          </label>
          <input
            type="date"
            value={deferralDate}
            onChange={(e) => setDeferralDate(e.target.value)}
            min={new Date().toISOString().split("T")[0]}
            style={{
              padding: "0.5rem",
              border: "1px solid #90cdf4",
              borderRadius: "4px",
              marginBottom: "0.75rem",
              width: "100%",
              maxWidth: "300px",
              boxSizing: "border-box",
            }}
          />
          <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.25rem" }}>
            Reason for deferral (optional)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. pre-booked holiday, medical procedure…"
            style={{
              width: "100%",
              padding: "0.5rem",
              border: "1px solid #90cdf4",
              borderRadius: "4px",
              minHeight: "60px",
              marginBottom: "0.75rem",
              boxSizing: "border-box",
            }}
          />
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              onClick={() => {
                if (!deferralDate) return;
                onRespond(summons.id, "defer", note, deferralDate);
                setShowDeferPicker(false);
              }}
              disabled={!deferralDate}
              style={{
                padding: "0.5rem 1rem",
                background: deferralDate ? "#2b6cb0" : "#a0aec0",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: deferralDate ? "pointer" : "not-allowed",
              }}
            >
              Confirm Deferral
            </button>
            <button
              onClick={() => setShowDeferPicker(false)}
              style={{
                padding: "0.5rem 1rem",
                background: "#e2e8f0",
                color: "#4a5568",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {summons.status === "responded" && (
        <div style={{ marginTop: "0.5rem", paddingLeft: "0.5rem" }}>
          <a
            href={`/questionnaire?summonsId=${summons.id}`}
            style={{
              display: "inline-block",
              padding: "0.5rem 1rem",
              background: "#2b6cb0",
              color: "white",
              textDecoration: "none",
              borderRadius: "4px",
              fontSize: "0.875rem",
            }}
          >
            Complete Eligibility Questionnaire →
          </a>
        </div>
      )}
    </div>
  );
}

function getCsrfToken(): string {
  const match = document.cookie.match(/tpt-csrf=([^;]+)/);
  return match ? match[1] : "";
}

function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8082";
}
