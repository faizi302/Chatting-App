// Footer.jsx
import React from "react";
import { ShieldCheck, Wifi, Zap } from "lucide-react";

export default function Footer() {
  return (
    <footer style={{
      height: 44, flexShrink: 0,
      background: "linear-gradient(110deg,#0f0c29 0%,#1a1040 50%,#0f0c29 100%)",
      borderTop: "1px solid rgba(124,58,237,0.15)",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 24px", position: "relative", overflow: "hidden", zIndex: 10,
    }}>
      {/* Top glow line */}
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0, height: 2,
        background: "linear-gradient(90deg,#7c3aed,#06b6d4,#ec4899,#7c3aed)",
        opacity: 0.55,
      }} />

      {/* Left */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#4ade80", fontSize: 13, fontWeight: 600 }}>
        <ShieldCheck size={15} color="#4ade80" />
        <span className="hidden sm:inline">End-to-End Secure</span>
      </div>

      {/* Center */}
      <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
        <Zap size={13} color="rgba(167,139,250,0.6)" />
        <span style={{
          fontSize: 13, fontWeight: 800,
          fontFamily: "'Syne',sans-serif",
          background: "linear-gradient(90deg,#a78bfa,#67e8f9)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
          letterSpacing: "0.02em",
        }}>
          StandardChat
        </span>
        <span style={{ fontSize: 12, color: "rgba(167,139,250,0.3)" }}>
          © {new Date().getFullYear()}
        </span>
      </div>

      {/* Right */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Wifi size={14} color="rgba(103,232,249,0.6)" />
        <div style={{
          width: 9, height: 9, borderRadius: "50%",
          background: "#4ade80", boxShadow: "0 0 7px #4ade80",
          animation: "pulse 2s infinite",
        }} />
        <span style={{ fontSize: 13, color: "rgba(103,232,249,0.55)", fontWeight: 500 }} className="hidden sm:inline">
          Live
        </span>
      </div>
    </footer>
  );
}