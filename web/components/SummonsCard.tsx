"use client";

import React from "react";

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

export default function SummonsCard({
  summons,
  onClaim,
  onRespond,
  claimed,
}: {
  summons: SummonsData;
  onClaim?: () => void;
  onRespond?: (response: string, note: string) => void;
  claimed?: boolean;
}) {
  const statusColors: Record<string, string> = {
    sent: "#e53e3e",
    received: "#dd6b20",
    responded: "#38a169",
    appeared: "#2b6cb0",
    excused: "#718096",
    disqualified: "#805ad5",
  };

  return (
    <div
      style={{
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        padding: "1.5rem",
        background: "white",
        marginBottom: "1rem",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1rem",
        }}
      >
        <h3 style={{ margin: 0, fontSize: "1.125rem" }}>
          {summons.fullName}
        </h3>
        <span
          style={{
            padding: "0.25rem 0.75rem",
            borderRadius: "9999px",
            fontSize: "0.75rem",
            fontWeight: 600,
            color: "white",
            background: statusColors[summons.status] || "#718096",
          }}
        >
          {summons.status}
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "0.5rem",
          fontSize: "0.875rem",
        }}
      >
        <p>
          <strong>Court:</strong> {summons.courtLocation}
        </p>
        <p>
          <strong>Date:</strong>{" "}
          {new Date(summons.appearanceDate).toLocaleDateString()}
        </p>
        <p>
          <strong>Time:</strong> {summons.appearanceTime}
        </p>
        <p>
          <strong>DOB:</strong> {summons.dob}
        </p>
      </div>

      {summons.address && (
        <p style={{ fontSize: "0.875rem", margin: "0.5rem 0" }}>
          <strong>Address:</strong> {summons.address}
        </p>
      )}

      {summons.response && (
        <p style={{ fontSize: "0.875rem", margin: "0.5rem 0" }}>
          <strong>Response:</strong> {summons.response}
          {summons.responseNote && ` — ${summons.responseNote}`}
        </p>
      )}

      {onClaim && !claimed && summons.status === "sent" && (
        <button
          onClick={onClaim}
          style={{
            marginTop: "1rem",
            padding: "0.5rem 1rem",
            background: "#2b6cb0",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            width: "100%",
          }}
        >
          Claim this Summons with RealMe
        </button>
      )}

      {onRespond && claimed && summons.status === "received" && (
        <div style={{ marginTop: "1rem" }}>
          <p style={{ fontSize: "0.875rem", fontWeight: 600, margin: "0 0 0.5rem" }}>
            Respond to Summons:
          </p>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button
              onClick={() => onRespond("attend", "")}
              style={{
                flex: 1,
                padding: "0.5rem",
                background: "#38a169",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              I Will Attend
            </button>
            <button
              onClick={() => onRespond("excuse", "")}
              style={{
                flex: 1,
                padding: "0.5rem",
                background: "#dd6b20",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Request Excusal
            </button>
            <button
              onClick={() => onRespond("defer", "")}
              style={{
                flex: 1,
                padding: "0.5rem",
                background: "#2b6cb0",
                color: "white",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Request Deferral
            </button>
          </div>
        </div>
      )}

      {claimed && summons.status === "responded" && (
        <div style={{ marginTop: "1rem" }}>
          <a
            href={`/questionnaire?id=${summons.id}`}
            style={{
              display: "block",
              textAlign: "center",
              padding: "0.5rem",
              background: "#2b6cb0",
              color: "white",
              textDecoration: "none",
              borderRadius: "4px",
            }}
          >
            Complete Eligibility Questionnaire
          </a>
        </div>
      )}
    </div>
  );
}