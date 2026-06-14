"use client";

import React, { useState, useEffect, useCallback } from "react";
import SummonsQRCode from "../../../components/SummonsQRCode";

interface Summons {
  id: string;
  token: string;
  fullName: string;
  dob: string;
  courtLocation: string;
  appearanceDate: string;
  appearanceTime: string;
  status: string;
  response: string;
}

const STATUS_COLORS: Record<string, string> = {
  sent: "#e53e3e",
  received: "#dd6b20",
  responded: "#38a169",
  appeared: "#2b6cb0",
  excused: "#718096",
  disqualified: "#805ad5",
};

const ALL_STATUSES = ["sent", "received", "responded", "appeared", "excused", "disqualified"];

export default function CourtSummonsPage() {
  const [items, setItems] = useState<Summons[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchName, setSearchName] = useState("");
  const [showDispatch, setShowDispatch] = useState(false);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchedToken, setDispatchedToken] = useState<string | null>(null);
  const [dispatchForm, setDispatchForm] = useState({
    fullName: "", dob: "", address: "", courtLocation: "",
    appearanceDate: "", appearanceTime: "09:00",
  });
  const [dispatchError, setDispatchError] = useState("");

  const PAGE_SIZE = 50;

  const fetchSummons = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        offset: String(page * PAGE_SIZE),
      });
      const res = await fetch(`${getApiUrl()}/court/summons?${params}`, {
        credentials: "include",
      });
      if (res.status === 401 || res.status === 403) {
        setError("Access denied — court staff login required.");
        return;
      }
      if (!res.ok) throw new Error("Failed to fetch summons");
      const data = await res.json();
      setItems(data.items ?? []);
      setTotal(data.total ?? 0);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load summons");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchSummons(); }, [fetchSummons]);

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    setDispatching(true);
    setDispatchError("");
    try {
      const csrfToken = getCsrfToken();
      const res = await fetch(`${getApiUrl()}/court/summons`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
        credentials: "include",
        body: JSON.stringify({
          ...dispatchForm,
          appearanceDate: new Date(dispatchForm.appearanceDate).toISOString(),
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to dispatch summons");
      }
      const data = await res.json();
      setDispatchedToken(data.token ?? null);
      setShowDispatch(false);
      setDispatchForm({ fullName: "", dob: "", address: "", courtLocation: "", appearanceDate: "", appearanceTime: "09:00" });
      fetchSummons();
    } catch (err: unknown) {
      setDispatchError(err instanceof Error ? err.message : "Dispatch failed");
    } finally {
      setDispatching(false);
    }
  };

  const displayed = items.filter((s) => {
    if (statusFilter && s.status !== statusFilter) return false;
    if (searchName && !s.fullName.toLowerCase().includes(searchName.toLowerCase())) return false;
    return true;
  });

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", margin: "0 0 0.25rem" }}>Court Staff — All Summons</h1>
          <p style={{ color: "#718096", margin: 0, fontSize: "0.875rem" }}>
            {total} total summons
          </p>
        </div>
        <button
          onClick={() => setShowDispatch(!showDispatch)}
          style={{
            padding: "0.5rem 1rem",
            background: showDispatch ? "#e53e3e" : "#2b6cb0",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          {showDispatch ? "Cancel" : "Dispatch New Summons"}
        </button>
      </div>

      {error && <p style={{ color: "#e53e3e", marginBottom: "1rem" }}>{error}</p>}

      {showDispatch && (
        <form
          onSubmit={handleDispatch}
          style={{ padding: "1.5rem", border: "1px solid #e2e8f0", borderRadius: "8px", marginBottom: "1.5rem", background: "#f7fafc" }}
        >
          <h3 style={{ margin: "0 0 1rem" }}>Dispatch Summons</h3>
          {dispatchError && <p style={{ color: "#e53e3e", marginBottom: "0.75rem" }}>{dispatchError}</p>}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            {[
              { label: "Full Name", key: "fullName", type: "text", required: true },
              { label: "Date of Birth", key: "dob", type: "date", required: true },
              { label: "Address", key: "address", type: "text", required: false },
              { label: "Court Location", key: "courtLocation", type: "text", required: true },
              { label: "Appearance Date", key: "appearanceDate", type: "date", required: true },
              { label: "Appearance Time", key: "appearanceTime", type: "time", required: true },
            ].map(({ label, key, type, required }) => (
              <div key={key}>
                <label style={{ display: "block", fontWeight: 600, fontSize: "0.875rem", marginBottom: "0.25rem" }}>
                  {label}{required && " *"}
                </label>
                <input
                  type={type}
                  value={(dispatchForm as Record<string, string>)[key]}
                  onChange={(e) => setDispatchForm({ ...dispatchForm, [key]: e.target.value })}
                  required={required}
                  style={{ width: "100%", padding: "0.5rem", border: "1px solid #cbd5e0", borderRadius: "4px", boxSizing: "border-box" }}
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            disabled={dispatching}
            style={{ marginTop: "1rem", padding: "0.5rem 1.5rem", background: "#2b6cb0", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}
          >
            {dispatching ? "Dispatching…" : "Dispatch"}
          </button>
        </form>
      )}

      {dispatchedToken && (
        <div style={{
          padding: "1.25rem",
          background: "#f0fff4",
          border: "1px solid #68d391",
          borderRadius: "8px",
          marginBottom: "1.5rem",
          display: "flex",
          gap: "1.5rem",
          alignItems: "flex-start",
          flexWrap: "wrap",
        }}>
          <div style={{ flex: 1 }}>
            <p style={{ margin: "0 0 0.5rem", fontWeight: 600, color: "#276749" }}>Summons dispatched successfully</p>
            <p style={{ margin: "0 0 0.75rem", fontSize: "0.875rem", color: "#4a5568" }}>
              Share this token with the juror or include the QR code in the physical letter.
            </p>
            <code style={{ display: "block", padding: "0.5rem 0.75rem", background: "#edf2f7", borderRadius: "4px", fontSize: "0.875rem", wordBreak: "break-all" }}>
              {dispatchedToken}
            </code>
          </div>
          <SummonsQRCode token={dispatchedToken} baseUrl={typeof window !== "undefined" ? window.location.origin : ""} />
          <button
            onClick={() => setDispatchedToken(null)}
            style={{ alignSelf: "flex-start", background: "none", border: "none", color: "#718096", cursor: "pointer", fontSize: "1.25rem", lineHeight: 1 }}
            aria-label="Dismiss"
          >
            ×
          </button>
        </div>
      )}

      <div style={{ display: "flex", gap: "1rem", marginBottom: "1.25rem", flexWrap: "wrap" }}>
        <input
          type="text"
          placeholder="Search by name…"
          value={searchName}
          onChange={(e) => setSearchName(e.target.value)}
          style={{ padding: "0.5rem 0.75rem", border: "1px solid #cbd5e0", borderRadius: "4px", minWidth: "200px" }}
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: "0.5rem 0.75rem", border: "1px solid #cbd5e0", borderRadius: "4px" }}
        >
          <option value="">All statuses</option>
          {ALL_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p style={{ color: "#718096" }}>Loading…</p>
      ) : displayed.length === 0 ? (
        <p style={{ color: "#718096" }}>No summons match the current filter.</p>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
            <thead>
              <tr style={{ background: "#f7fafc", textAlign: "left" }}>
                {["Name", "Court", "Appearance", "Status", "Response", ""].map((h) => (
                  <th key={h} style={{ padding: "0.75rem 1rem", borderBottom: "2px solid #e2e8f0", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayed.map((s) => (
                <tr key={s.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                  <td style={{ padding: "0.75rem 1rem", fontWeight: 600 }}>{s.fullName}</td>
                  <td style={{ padding: "0.75rem 1rem" }}>{s.courtLocation}</td>
                  <td style={{ padding: "0.75rem 1rem", whiteSpace: "nowrap" }}>
                    {new Date(s.appearanceDate).toLocaleDateString()} {s.appearanceTime}
                  </td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <span style={{
                      padding: "0.2rem 0.6rem",
                      borderRadius: "9999px",
                      fontSize: "0.75rem",
                      fontWeight: 600,
                      color: "white",
                      background: STATUS_COLORS[s.status] || "#718096",
                    }}>
                      {s.status}
                    </span>
                  </td>
                  <td style={{ padding: "0.75rem 1rem", color: "#718096" }}>{s.response || "—"}</td>
                  <td style={{ padding: "0.75rem 1rem" }}>
                    <a href={`/summons/${s.token}`} style={{ color: "#2b6cb0", textDecoration: "underline" }}>
                      View →
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {totalPages > 1 && (
        <div style={{ display: "flex", gap: "0.5rem", marginTop: "1.25rem", alignItems: "center" }}>
          <button
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={page === 0}
            style={{ padding: "0.4rem 0.8rem", border: "1px solid #cbd5e0", borderRadius: "4px", cursor: page === 0 ? "not-allowed" : "pointer", background: "white" }}
          >
            ← Prev
          </button>
          <span style={{ fontSize: "0.875rem", color: "#718096" }}>
            Page {page + 1} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={page >= totalPages - 1}
            style={{ padding: "0.4rem 0.8rem", border: "1px solid #cbd5e0", borderRadius: "4px", cursor: page >= totalPages - 1 ? "not-allowed" : "pointer", background: "white" }}
          >
            Next →
          </button>
        </div>
      )}

      <div style={{ marginTop: "2rem" }}>
        <a href="/" style={{ color: "#2b6cb0", textDecoration: "underline" }}>← Back to Home</a>
      </div>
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
