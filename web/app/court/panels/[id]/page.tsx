"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";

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

interface PanelMember {
  id: string;
  panelId: string;
  summonsId: string;
  fullName: string;
  status: string;
  selectedAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  pending: "#dd6b20",
  seated: "#38a169",
  standby: "#2b6cb0",
  dismissed: "#718096",
};

const PANEL_STATUSES = ["pending", "seated", "standby", "dismissed"];

export default function PanelDetailPage() {
  const params = useParams<{ id: string }>();
  const panelId = params.id;

  const [panel, setPanel] = useState<Panel | null>(null);
  const [members, setMembers] = useState<PanelMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMsg, setActionMsg] = useState("");
  const [showAddJuror, setShowAddJuror] = useState(false);
  const [addForm, setAddForm] = useState({ summonsId: "", fullName: "" });
  const [addError, setAddError] = useState("");

  const fetchPanel = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${getApiUrl()}/court/panels/${panelId}`, {
        credentials: "include",
      });
      if (res.status === 401 || res.status === 403) {
        setError("Access denied — court staff login required.");
        return;
      }
      if (res.status === 404) {
        setError("Panel not found.");
        return;
      }
      if (!res.ok) throw new Error("Failed to load panel");
      const data = await res.json();
      setPanel(data.panel);
      setMembers(data.members ?? []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load panel");
    } finally {
      setLoading(false);
    }
  }, [panelId]);

  useEffect(() => { fetchPanel(); }, [fetchPanel]);

  const updatePanelStatus = async (status: string) => {
    setActionMsg("");
    try {
      const csrfToken = getCsrfToken();
      const res = await fetch(`${getApiUrl()}/court/panels/${panelId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to update status");
      }
      setActionMsg(`Panel status updated to "${status}"`);
      fetchPanel();
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : "Update failed");
    }
  };

  const updateMemberStatus = async (memberId: string, status: string) => {
    setActionMsg("");
    try {
      const csrfToken = getCsrfToken();
      const res = await fetch(`${getApiUrl()}/court/panels/members/${memberId}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to update member status");
      }
      setActionMsg(`Member status updated to "${status}"`);
      fetchPanel();
    } catch (err: unknown) {
      setActionMsg(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleAddJuror = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError("");
    try {
      const csrfToken = getCsrfToken();
      const res = await fetch(`${getApiUrl()}/court/panels/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        credentials: "include",
        body: JSON.stringify({ panelId, summonsId: addForm.summonsId, fullName: addForm.fullName }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to add juror");
      }
      setAddForm({ summonsId: "", fullName: "" });
      setShowAddJuror(false);
      fetchPanel();
    } catch (err: unknown) {
      setAddError(err instanceof Error ? err.message : "Failed to add juror");
    }
  };

  if (loading) return <p style={{ color: "#718096" }}>Loading panel…</p>;
  if (error) return <p style={{ color: "#e53e3e" }}>{error}</p>;
  if (!panel) return <p style={{ color: "#718096" }}>Panel not found.</p>;

  const seatedCount = members.filter((m) => m.status === "seated").length;

  return (
    <div>
      <div style={{ marginBottom: "1.5rem" }}>
        <a href="/court/panels" style={{ color: "#2b6cb0", textDecoration: "underline", fontSize: "0.875rem" }}>
          ← Back to Panels
        </a>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.25rem" }}>
            {panel.courtLocation} — {panel.caseNumber}
          </h1>
          <p style={{ color: "#718096", margin: 0, fontSize: "0.875rem" }}>
            {panel.caseType} case · {new Date(panel.sittingDate).toLocaleDateString()}
            {panel.judgeName && ` · ${panel.judgeName}`}
          </p>
        </div>
        <span style={{
          padding: "0.35rem 0.9rem",
          borderRadius: "9999px",
          fontWeight: 600,
          fontSize: "0.875rem",
          color: "white",
          background: STATUS_COLORS[panel.status] || "#718096",
        }}>
          {panel.status}
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
        {[
          { label: "Jurors Required", value: panel.jurorCount },
          { label: "Seated", value: seatedCount },
          { label: "Total Members", value: members.length },
          { label: "Remaining", value: Math.max(0, panel.jurorCount - seatedCount) },
        ].map(({ label, value }) => (
          <div key={label} style={{ padding: "1rem", background: "#f7fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
            <p style={{ margin: "0 0 0.25rem", fontSize: "0.75rem", color: "#718096", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</p>
            <p style={{ margin: 0, fontSize: "1.5rem", fontWeight: 700 }}>{value}</p>
          </div>
        ))}
      </div>

      <div style={{ marginBottom: "1.5rem" }}>
        <p style={{ fontWeight: 600, marginBottom: "0.5rem", fontSize: "0.875rem" }}>Panel Status</p>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          {PANEL_STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => updatePanelStatus(s)}
              disabled={panel.status === s}
              style={{
                padding: "0.4rem 0.9rem",
                border: `2px solid ${STATUS_COLORS[s] || "#718096"}`,
                borderRadius: "9999px",
                background: panel.status === s ? (STATUS_COLORS[s] || "#718096") : "white",
                color: panel.status === s ? "white" : (STATUS_COLORS[s] || "#718096"),
                cursor: panel.status === s ? "default" : "pointer",
                fontWeight: 600,
                fontSize: "0.8rem",
              }}
            >
              {s}
            </button>
          ))}
        </div>
        {actionMsg && (
          <p style={{ color: "#38a169", marginTop: "0.5rem", fontSize: "0.875rem" }}>{actionMsg}</p>
        )}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem" }}>
        <h2 style={{ margin: 0, fontSize: "1.125rem" }}>Panel Members ({members.length})</h2>
        <button
          onClick={() => setShowAddJuror(!showAddJuror)}
          style={{
            padding: "0.4rem 0.9rem",
            background: showAddJuror ? "#e53e3e" : "#2b6cb0",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
            fontSize: "0.875rem",
          }}
        >
          {showAddJuror ? "Cancel" : "Add Juror"}
        </button>
      </div>

      {showAddJuror && (
        <form
          onSubmit={handleAddJuror}
          style={{ padding: "1rem", background: "#f7fafc", border: "1px solid #e2e8f0", borderRadius: "8px", marginBottom: "1rem" }}
        >
          {addError && <p style={{ color: "#e53e3e", marginBottom: "0.5rem" }}>{addError}</p>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            <div>
              <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.25rem" }}>Summons ID</label>
              <input
                type="text"
                value={addForm.summonsId}
                onChange={(e) => setAddForm({ ...addForm, summonsId: e.target.value })}
                placeholder="UUID from summons"
                required
                style={{ width: "100%", padding: "0.5rem", border: "1px solid #cbd5e0", borderRadius: "4px", boxSizing: "border-box" }}
              />
            </div>
            <div>
              <label style={{ display: "block", fontSize: "0.875rem", fontWeight: 600, marginBottom: "0.25rem" }}>Full Name</label>
              <input
                type="text"
                value={addForm.fullName}
                onChange={(e) => setAddForm({ ...addForm, fullName: e.target.value })}
                required
                style={{ width: "100%", padding: "0.5rem", border: "1px solid #cbd5e0", borderRadius: "4px", boxSizing: "border-box" }}
              />
            </div>
          </div>
          <button
            type="submit"
            style={{ marginTop: "0.75rem", padding: "0.5rem 1.25rem", background: "#2b6cb0", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}
          >
            Add to Panel
          </button>
        </form>
      )}

      {members.length === 0 ? (
        <p style={{ color: "#718096" }}>No members added yet.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
            <thead>
              <tr style={{ background: "#f7fafc", textAlign: "left" }}>
                {["Name", "Status", "Selected At", "Update Status"].map((h) => (
                  <th key={h} style={{ padding: "0.75rem 1rem", borderBottom: "2px solid #e2e8f0" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.75rem 1rem", fontWeight: 600 }}>{m.fullName}</td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <span style={{
                      padding: "0.2rem 0.6rem",
                      borderRadius: "9999px",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      color: "white",
                      background: STATUS_COLORS[m.status] || "#718096",
                    }}>
                      {m.status}
                    </span>
                  </td>
                  <td style={{ padding: "0.75rem 1rem", color: "#718096", whiteSpace: "nowrap" }}>
                    {new Date(m.selectedAt).toLocaleString()}
                  </td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <select
                      value={m.status}
                      onChange={(e) => updateMemberStatus(m.id, e.target.value)}
                      style={{ padding: "0.35rem 0.5rem", border: "1px solid #cbd5e0", borderRadius: "4px", fontSize: "0.8rem" }}
                    >
                      {PANEL_STATUSES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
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
