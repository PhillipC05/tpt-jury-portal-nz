"use client";

import React, { useState, useEffect } from "react";

interface AuthStatus {
  authenticated: boolean;
  identity?: {
    fullName: string;
    assurance: string;
    isVerified: boolean;
  };
}

export default function NavBar() {
  const [auth, setAuth] = useState<AuthStatus | null>(null);

  useEffect(() => {
    fetch(`${getApiUrl()}/auth/status`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setAuth(data))
      .catch(() => setAuth({ authenticated: false }));
  }, []);

  return (
    <header
      style={{
        background: "#1a365d",
        color: "white",
        padding: "0.875rem 2rem",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <a href="/" style={{ color: "white", textDecoration: "none" }}>
        <strong style={{ fontSize: "1.125rem" }}>Secure Jury Duty Portal</strong>
        <span style={{ marginLeft: "0.75rem", opacity: 0.7, fontSize: "0.875rem" }}>
          Ministry of Justice — New Zealand
        </span>
      </a>

      <nav style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
        {auth === null ? (
          <span style={{ opacity: 0.6, fontSize: "0.875rem" }}>…</span>
        ) : auth.authenticated && auth.identity ? (
          <>
            <span style={{ fontSize: "0.875rem", opacity: 0.85 }}>
              {auth.identity.fullName}
              {auth.identity.isVerified && (
                <span
                  title="RealMe Verified"
                  style={{
                    marginLeft: "0.4rem",
                    background: "#38a169",
                    color: "white",
                    fontSize: "0.65rem",
                    fontWeight: 700,
                    padding: "0.1rem 0.4rem",
                    borderRadius: "9999px",
                    verticalAlign: "middle",
                  }}
                >
                  ✓ Verified
                </span>
              )}
            </span>
            <a
              href="/summons/my"
              style={{ color: "white", textDecoration: "none", fontSize: "0.875rem", opacity: 0.85 }}
            >
              My Summons
            </a>
            <a
              href="/auth/logout"
              style={{
                color: "white",
                textDecoration: "none",
                fontSize: "0.875rem",
                padding: "0.35rem 0.8rem",
                border: "1px solid rgba(255,255,255,0.4)",
                borderRadius: "4px",
              }}
            >
              Log Out
            </a>
          </>
        ) : (
          <>
            <a
              href="/"
              style={{ color: "white", textDecoration: "none", fontSize: "0.875rem", opacity: 0.85 }}
            >
              Home
            </a>
            <a
              href="/auth/login"
              style={{
                color: "white",
                textDecoration: "none",
                fontSize: "0.875rem",
                padding: "0.35rem 0.8rem",
                background: "#2b6cb0",
                borderRadius: "4px",
              }}
            >
              Login with RealMe
            </a>
          </>
        )}
      </nav>
    </header>
  );
}

function getApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8082";
}
