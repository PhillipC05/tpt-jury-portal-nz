"use client";

import React, { useEffect, useRef } from "react";

export default function SummonsQRCode({
  token,
  baseUrl,
}: {
  token: string;
  baseUrl?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const url = `${baseUrl ?? ""}/summons/${token}`;

  useEffect(() => {
    if (!canvasRef.current || !token) return;
    import("qrcode").then((QRCodeLib) => {
      QRCodeLib.toCanvas(canvasRef.current!, url, {
        width: 180,
        margin: 2,
        errorCorrectionLevel: "M",
        color: { dark: "#1a365d", light: "#ffffff" },
      });
    });
  }, [url, token]);

  return (
    <div
      style={{
        display: "inline-flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.5rem",
        padding: "1rem",
        border: "1px solid #e2e8f0",
        borderRadius: "8px",
        background: "white",
      }}
    >
      <canvas
        ref={canvasRef}
        width={180}
        height={180}
        aria-label={`QR code — scan to view summons ${token}`}
        role="img"
        style={{ display: "block", borderRadius: "4px" }}
      />
      <p style={{ margin: 0, fontSize: "0.75rem", color: "#718096", textAlign: "center", maxWidth: "180px" }}>
        Scan to view summons online
      </p>
    </div>
  );
}
