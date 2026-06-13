import React from "react";

export const metadata = {
  title: "Secure Jury Duty Portal — TPT NZ",
  description:
    "New Zealand Secure Jury Duty Portal — Digital summons management, eligibility assessment, and panel management.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif" }}>
        <header
          style={{
            background: "#1a365d",
            color: "white",
            padding: "1rem 2rem",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div>
            <strong style={{ fontSize: "1.25rem" }}>
              Secure Jury Duty Portal
            </strong>
            <span style={{ marginLeft: "0.75rem", opacity: 0.8 }}>
              Ministry of Justice — New Zealand
            </span>
          </div>
          <nav>
            <a
              href="/"
              style={{ color: "white", marginRight: "1rem", textDecoration: "none" }}
            >
              Home
            </a>
            <a
              href="/auth/login"
              style={{ color: "white", textDecoration: "none" }}
            >
              Login with RealMe
            </a>
          </nav>
        </header>
        <main style={{ maxWidth: 1200, margin: "0 auto", padding: "2rem" }}>
          {children}
        </main>
        <footer
          style={{
            textAlign: "center",
            padding: "1rem",
            color: "#666",
            fontSize: "0.875rem",
            borderTop: "1px solid #e2e8f0",
          }}
        >
          &copy; {new Date().getFullYear()} TPT NZ — Secure Jury Duty Portal
        </footer>
      </body>
    </html>
  );
}