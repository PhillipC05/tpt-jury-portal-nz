"use client";

import React, { useState, useEffect } from "react";

interface Panel {
  id: string;
  courtLocation: string;
  sittingDate: string;
  judgeName: string;
  caseNumber: string;
  caseType: string;
  jurorCount: number;
  status: string;
}

export default function CourtPanelsPage() {
  const [panels, setPanels] = useState<Panel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newPanel, setNewPanel] = useState({
    courtLocation: "",
    sittingDate: "",
    judgeName: "",
    caseNumber: "",
    caseType: "criminal",
    jurorCount: 12,
  });

  useEffect(() => {
    fetchPanels();
  }, []);

  const fetchPanels = async () => {
    try {
      const res = await fetch(`${getApiUrl()}/court/panels`, {
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to fetch panels");
      const data = await res.json();
      setPanels(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load panels");
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePanel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`${getApiUrl()}/court/panels`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          ...newPanel,
          sittingDate: new Date(newPanel.sittingDate).toISOString(),
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create panel");
      }
      setShowCreateForm(false);
      setNewPanel({
        courtLocation: "",
        sittingDate: "",
        judgeName: "",
        caseNumber: "",
        caseType: "criminal",
        jurorCount: 12,
      });
      fetchPanels();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create panel");
    }
  };

  const statusColors: Record<string, string> = {
    pending: "#dd6b20",
    seated: "#38a169",
    standby: "#2b6cb0",
    dismissed: "#718096",
  };

  return (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "1.5rem",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.25rem" }}>
            Court Staff — Jury Panels
          </h1>
          <p style={{ color: "#718096", margin: 0, fontSize: "0.875rem" }}>
            Manage jury panels for court sittings
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          style={{
            padding: "0.5rem 1rem",
            background: showCreateForm ? "#e53e3e" : "#2b6cb0",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          {showCreateForm ? "Cancel" : "Create New Panel"}
        </button>
      </div>

      {error && (
        <p style={{ color: "#e53e3e", marginBottom: "1rem" }}>{error}</p>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleCreatePanel}
          style={{
            padding: "1.5rem",
            border: "1px solid #e2e8f0",
            borderRadius: "8px",
            marginBottom: "1.5rem",
            background: "#f7fafc",
          }}
        >
          <h3 style={{ margin: "0 0 1rem" }}>Create New Panel</h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "1rem",
            }}
          >
            <div>
              <label style={{ display: "block", fontWeight: 600, fontSize: "0.875rem", marginBottom: "0.25rem" }}>
                Court Location
              </label>
              <input
                type="text"
                value={newPanel.courtLocation}
                onChange={(e) =>
                  setNewPanel({ ...newPanel, courtLocation: e.target.value })
                }
                required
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
              <label style={{ display: "block", fontWeight: 600, fontSize: "0.875rem", marginBottom: "0.25rem" }}>
                Sitting Date
              </label>
              <input
                type="date"
                value={newPanel.sittingDate}
                onChange={(e) =>
                  setNewPanel({ ...newPanel, sittingDate: e.target.value })
                }
                required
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
              <label style={{ display: "block", fontWeight: 600, fontSize: "0.875rem", marginBottom: "0.25rem" }}>
                Judge Name
              </label>
              <input
                type="text"
                value={newPanel.judgeName}
                onChange={(e) =>
                  setNewPanel({ ...newPanel, judgeName: e.target.value })
                }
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
              <label style={{ display: "block", fontWeight: 600, fontSize: "0.875rem", marginBottom: "0.25rem" }}>
                Case Number
              </label>
              <input
                type="text"
                value={newPanel.caseNumber}
                onChange={(e) =>
                  setNewPanel({ ...newPanel, caseNumber: e.target.value })
                }
                required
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
              <label style={{ display: "block", fontWeight: 600, fontSize: "0.875rem", marginBottom: "0.25rem" }}>
                Case Type
              </label>
              <select
                value={newPanel.caseType}
                onChange={(e) =>
                  setNewPanel({ ...newPanel, caseType: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "0.5rem",
                  border: "1px solid #cbd5e0",
                  borderRadius: "4px",
                }}
              >
                <option value="criminal">Criminal</option>
                <option value="civil">Civil</option>
                <option value="family">Family</option>
              </select>
            </div>
            <div>
              <label style={{ display: "block", fontWeight: 600, fontSize: "0.875rem", marginBottom: "0.25rem" }}>
                Juror Count
              </label>
              <input
                type="number"
                value={newPanel.jurorCount}
                onChange={(e) =>
                  setNewPanel({ ...newPanel, jurorCount: parseInt(e.target.value) || 12 })
                }
                min={1}
                max={20}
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
          <button
            type="submit"
            style={{
              marginTop: "1rem",
              padding: "0.5rem 1.5rem",
              background: "#2b6cb0",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Create Panel
          </button>
        </form>
      )}

      {loading && <p>Loading panels...</p>}

      {!loading && panels.length === 0 && (
        <p style={{ color: "#718096" }}>No jury panels yet.</p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {panels.map((panel) => (
          <div
            key={panel.id}
            style={{
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              padding: "1.25rem",
              background: "white",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.75rem",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "1.125rem" }}>
                {panel.courtLocation} — {panel.caseNumber}
              </h3>
              <span
                style={{
                  padding: "0.25rem 0.75rem",
                  borderRadius: "9999px",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  color: "white",
                  background: statusColors[panel.status] || "#718096",
                }}
              >
                {panel.status}
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                gap: "0.5rem",
                fontSize: "0.875rem",
              }}
            >
              <p>
                <strong>Date:</strong>{" "}
                {new Date(panel.sittingDate).toLocaleDateString()}
              </p>
              <p>
                <strong>Judge:</strong> {panel.judgeName || "—"}
              </p>
              <p>
                <strong>Type:</strong> {panel.caseType}
              </p>
              <p>
                <strong>Jurors:</strong> {panel.jurorCount}
              </p>
            </div>
            <div style={{ marginTop: "0.75rem" }}>
              <a
                href={`/court/panels/${panel.id}`}
                style={{
                  color: "#2b6cb0",
                  textDecoration: "underline",
                  fontSize: "0.875rem",
                }}
              >
                View Panel Details &rarr;
              </a>
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "2rem" }}>
        <a
          href="/"
          style={{ color: "#2b6cb0", textDecoration: "underline" }}
        >
          &larr; Back to Home
        </a>
      </div>
    </div>
  );
}

function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8082";
}