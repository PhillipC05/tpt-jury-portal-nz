"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import SummonsCard from "../../../components/SummonsCard";
import SummonsQRCode from "../../../components/SummonsQRCode";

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

export default function SummonsDetailPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const [summons, setSummons] = useState<SummonsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [claimed, setClaimed] = useState(false);
  const [actionError, setActionError] = useState("");
  const [showDeferPicker, setShowDeferPicker] = useState(false);
  const [deferralDate, setDeferralDate] = useState("");
  const [deferralNote, setDeferralNote] = useState("");

  useEffect(() => {
    const fetchSummons = async () => {
      try {
        const res = await fetch(
          `${getApiUrl()}/summons/lookup/${encodeURIComponent(token)}`
        );
        if (!res.ok) throw new Error("Summons not found");
        const data = await res.json();
        setSummons(data);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load summons");
      } finally {
        setLoading(false);
      }
    };
    fetchSummons();
  }, [token]);

  const handleClaim = async () => {
    setActionError("");
    try {
      const csrfToken = getCsrfToken();
      const res = await fetch(`${getApiUrl()}/summons/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        credentials: "include",
        body: JSON.stringify({ token }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to claim summons");
      }
      const data = await res.json();
      setSummons(data);
      setClaimed(true);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Failed to claim");
    }
  };

  const handleRespond = async (response: string, note: string) => {
    setActionError("");

    if (response === "defer") {
      setShowDeferPicker(true);
      return;
    }

    await submitRespond(response, note);
  };

  const submitRespond = async (response: string, note: string, deferDate?: string) => {
    if (!summons) return;
    try {
      const body: Record<string, unknown> = { response, responseNote: note };
      if (response === "defer" && deferDate) {
        body.deferralDate = new Date(deferDate).toISOString();
      }
      const csrfToken = getCsrfToken();
      const res = await fetch(`${getApiUrl()}/summons/${summons.id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        credentials: "include",
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to record response");
      }
      setSummons((prev) => prev ? { ...prev, response, status: "responded" } : prev);
      setShowDeferPicker(false);
    } catch (err: unknown) {
      setActionError(err instanceof Error ? err.message : "Response failed");
    }
  };

  if (loading) return <p style={{ color: "#718096" }}>Loading summons…</p>;
  if (error) return <p style={{ color: "#e53e3e" }}>{error}</p>;
  if (!summons) return <p>Summons not found.</p>;

  const isClaimed = claimed || summons.status !== "sent";

  return (
    <div>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>Summons Details</h1>

      {actionError && (
        <p style={{ color: "#e53e3e", marginBottom: "0.75rem" }}>{actionError}</p>
      )}

      <div style={{ display: "flex", gap: "1.5rem", flexWrap: "wrap", alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <SummonsCard
            summons={summons}
            onClaim={handleClaim}
            onRespond={isClaimed && summons.status === "received" ? handleRespond : undefined}
            claimed={isClaimed}
          />
        </div>
        <div style={{ flexShrink: 0 }}>
          <SummonsQRCode token={summons.token} baseUrl={typeof window !== "undefined" ? window.location.origin : ""} />
        </div>
      </div>

      {showDeferPicker && (
        <div style={{
          padding: "1.25rem",
          background: "#ebf8ff",
          border: "1px solid #90cdf4",
          borderRadius: "8px",
          marginTop: "1rem",
        }}>
          <p style={{ margin: "0 0 0.75rem", fontWeight: 600 }}>Request Deferral — Choose a new date</p>
          <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.25rem" }}>Preferred deferral date *</label>
          <input
            type="date"
            value={deferralDate}
            onChange={(e) => setDeferralDate(e.target.value)}
            min={new Date().toISOString().split("T")[0]}
            required
            style={{ padding: "0.5rem", border: "1px solid #90cdf4", borderRadius: "4px", marginBottom: "0.75rem", width: "100%", maxWidth: "280px", boxSizing: "border-box" }}
          />
          <label style={{ display: "block", fontSize: "0.875rem", marginBottom: "0.25rem" }}>Reason (optional)</label>
          <textarea
            value={deferralNote}
            onChange={(e) => setDeferralNote(e.target.value)}
            placeholder="e.g. overseas travel, medical appointment…"
            style={{ width: "100%", padding: "0.5rem", border: "1px solid #90cdf4", borderRadius: "4px", minHeight: "60px", marginBottom: "0.75rem", boxSizing: "border-box" }}
          />
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              onClick={() => deferralDate && submitRespond("defer", deferralNote, deferralDate)}
              disabled={!deferralDate}
              style={{
                padding: "0.5rem 1.25rem",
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
              style={{ padding: "0.5rem 1.25rem", background: "#e2e8f0", color: "#4a5568", border: "none", borderRadius: "4px", cursor: "pointer" }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {isClaimed && summons.status === "responded" && (
        <div style={{ marginTop: "1rem" }}>
          <a
            href={`/questionnaire?summonsId=${summons.id}`}
            style={{
              display: "inline-block",
              padding: "0.6rem 1.25rem",
              background: "#2b6cb0",
              color: "white",
              textDecoration: "none",
              borderRadius: "4px",
            }}
          >
            Complete Eligibility Questionnaire →
          </a>
        </div>
      )}

      <div style={{ marginTop: "1.5rem" }}>
        <a href="/" style={{ color: "#2b6cb0", textDecoration: "underline" }}>← Back to Home</a>
      </div>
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
