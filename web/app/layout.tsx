import React from "react";
import NavBar from "../components/NavBar";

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
        <NavBar />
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
