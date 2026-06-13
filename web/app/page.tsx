"use client";

import React, { useState } from "react";

export default function HomePage() {
  const [token, setToken] = useState("");
  const [lookupResult, setLookupResult] = useState<Record<string, unknown> | null>(null);
  const [lookupError, setLookupError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setLookupError("");
    setLookupResult(null);

    try {
      const res = await fetch(
        `${getApiUrl()}/summons/lookup/${encodeURIComponent(token)}`
      );
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Summons not found");
      }
      const data = await res.json();
      setLookupResult(data);
    } catch (err: unknown) {
      setLookupError(err instanceof Error ? err.message : "Lookup failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <section
        style={{
          textAlign: "center",
          padding: "3rem 1rem",
          background: "#f7fafc",
          borderRadius: "8px",
          marginBottom: "2rem",
        }}
      >
        <h1 style={{ fontSize: "2rem", margin: "0 0 0.5rem" }}>
          Secure Jury Duty Portal
        </h1>
        <p style={{ color: "#4a5568", fontSize: "1.125rem", margin: 0 }}>
          New Zealand Ministry of Justice — Digital Jury Summons Management
        </p>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "1.5rem",
          marginBottom: "2rem",
        }}
      >
        <Card
          title="Look Up Your Summons"
          description="Enter the secure token from your jury summons letter to view your details."
        >
          <form onSubmit={handleLookup}>
            <input
              type="text"
              placeholder="Enter your summons token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              style={{
                width: "100%",
                padding: "0.75rem",
                fontSize: "1rem",
                border: "1px solid #cbd5e0",
                borderRadius: "4px",
                marginBottom: "0.75rem",
                boxSizing: "border-box",
              }}
              required
            />
            <button
              type="submit"
              disabled={loading}
              style={{
                width: "100%",
                padding: "0.75rem",
                background: "#2b6cb0",
                color: "white",
                border: "none",
                borderRadius: "4px",
                fontSize: "1rem",
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? "Looking up..." : "Look Up Summons"}
            </button>
          </form>
          {lookupError && (
            <p style={{ color: "#e53e3e", marginTop: "0.75rem" }}>
              {lookupError}
            </p>
          )}
          {lookupResult && (
            <div
              style={{
                marginTop: "1rem",
                padding: "1rem",
                background: "#edf2f7",
                borderRadius: "4px",
              }}
            >
              <p>
                <strong>Name:</strong> {lookupResult.fullName as string}
              </p>
              <p>
                <strong>Court:</strong> {lookupResult.courtLocation as string}
              </p>
              <p>
                <strong>Appearance:</strong>{" "}
                {new Date(
                  lookupResult.appearanceDate as string
                ).toLocaleDateString()}{" "}
                at {lookupResult.appearanceTime as string}
              </p>
              <p>
                <strong>Status:</strong> {lookupResult.status as string}
              </p>
              <a
                href={`/summons/${lookupResult.token as string}`}
                style={{
                  display: "inline-block",
                  marginTop: "0.5rem",
                  padding: "0.5rem 1rem",
                  background: "#2b6cb0",
                  color: "white",
                  textDecoration: "none",
                  borderRadius: "4px",
                }}
              >
                View Full Details
              </a>
            </div>
          )}
        </Card>

        <Card
          title="For Jurors"
          description="Received a summons? Log in with RealMe to claim, respond, and complete your eligibility questionnaire."
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <a
              href="/auth/login"
              style={{
                padding: "0.75rem",
                background: "#2b6cb0",
                color: "white",
                textAlign: "center",
                textDecoration: "none",
                borderRadius: "4px",
              }}
            >
              Login with RealMe
            </a>
            <a
              href="/summons/my"
              style={{
                padding: "0.75rem",
                background: "#edf2f7",
                color: "#2b6cb0",
                textAlign: "center",
                textDecoration: "none",
                borderRadius: "4px",
                border: "1px solid #2b6cb0",
              }}
            >
              My Summons
            </a>
            <a
              href="/questionnaire"
              style={{
                padding: "0.75rem",
                background: "#edf2f7",
                color: "#2b6cb0",
                textAlign: "center",
                textDecoration: "none",
                borderRadius: "4px",
                border: "1px solid #2b6cb0",
              }}
            >
              Eligibility Questionnaire
            </a>
          </div>
        </Card>

        <Card
          title="For Court Staff"
          description="Manage summons, jury panels, and excusal requests."
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            <a
              href="/court/panels"
              style={{
                padding: "0.75rem",
                background: "#2b6cb0",
                color: "white",
                textAlign: "center",
                textDecoration: "none",
                borderRadius: "4px",
              }}
            >
              Manage Panels
            </a>
            <a
              href="/court/summons"
              style={{
                padding: "0.75rem",
                background: "#edf2f7",
                color: "#2b6cb0",
                textAlign: "center",
                textDecoration: "none",
                borderRadius: "4px",
                border: "1px solid #2b6cb0",
              }}
            >
              View All Summons
            </a>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        padding: "1.5rem",
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        background: "white",
      }}
    >
      <h2 style={{ fontSize: "1.25rem", margin: "0 0 0.5rem" }}>{title}</h2>
      <p style={{ color: "#718096", fontSize: "0.875rem", margin: "0 0 1rem" }}>
        {description}
      </p>
      {children}
    </div>
  );
}

function getApiUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:8082"
  );
}