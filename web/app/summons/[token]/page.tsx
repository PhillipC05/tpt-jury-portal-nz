"use client";

import React, { useState, useEffect } from "react";
import SummonsCard from "../../../components/SummonsCard";

export default function SummonsDetailPage({
  params,
}: {
  params: { token: string };
}) {
  const { token } = params;
  const [summons, setSummons] = useState<Record<string, unknown> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [claimed, setClaimed] = useState(false);

  useEffect(() => {
    const fetchSummons = async () => {
      try {
        const res = await fetch(
          `${getApiUrl()}/summons/lookup/${encodeURIComponent(token)}`
        );
        if (!res.ok) {
          throw new Error("Summons not found");
        }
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
    try {
      const res = await fetch(`${getApiUrl()}/summons/claim`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
      setError(err instanceof Error ? err.message : "Failed to claim");
    }
  };

  if (loading) return <p>Loading summons...</p>;
  if (error) return <p style={{ color: "#e53e3e" }}>{error}</p>;
  if (!summons) return <p>Summons not found.</p>;

  return (
    <div>
      <h1 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>
        Summons Details
      </h1>
      <SummonsCard
        summons={summons as Record<string, unknown> as any}
        onClaim={handleClaim}
        claimed={claimed || summons.status !== "sent"}
      />
      <div style={{ marginTop: "1rem" }}>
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