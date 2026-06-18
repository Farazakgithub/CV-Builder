import React from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { storage } from "../utils/storage";

export default function Dashboard() {
  const { user }  = useAuth();
  const navigate  = useNavigate();
  const usage     = storage.getUsage();
  const scans     = storage.getScans();
  const interviews= storage.getInterviews();
  const cvs       = storage.getCVs();

  const isFree = user?.plan === "free" || !user?.plan;

  const cards = [
    {
      icon: "🔍",
      title: "ATS Scans",
      val: scans.length,
      sub: isFree ? `${usage.scans}/3 free used this month` : "Unlimited scans unlocked ✨",
      to: "/ats"
    },
    {
      icon: "📄",
      title: "Saved CVs",
      val: cvs.length,
      sub: "Click to create or edit",
      to: "/cv"
    },
    {
      icon: "🎤",
      title: "Mock Interviews",
      val: interviews.length,
      sub: isFree ? `${usage.interviews}/2 free used` : "Unlimited interviews unlocked ✨",
      to: "/interview"
    },
  ];

  const lastScan = scans[0];

  return (
    <div style={{ padding: 32, maxWidth: 900, margin: "0 auto" }}>

      {/* Welcome */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: "#1e1b4b", margin: 0 }}>
          Assalam Walaikum, {user?.name?.split(" ")[0]}! 👋
        </h1>
        <p style={{ color: "#6b7280", marginTop: 6 }}>Your AI career assistant is ready.</p>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 16, marginBottom: 28 }}>
        {cards.map(c => (
          <div key={c.title} onClick={() => navigate(c.to)} style={{
            background: "#fff", borderRadius: 12, padding: "20px 22px",
            cursor: "pointer", border: "1.5px solid #ede9fe", transition: "all .2s",
            boxShadow: "0 1px 4px rgba(124,58,237,0.06)",
          }}
          onMouseEnter={e => e.currentTarget.style.borderColor = "#7c3aed"}
          onMouseLeave={e => e.currentTarget.style.borderColor = "#ede9fe"}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{c.icon}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: "#4c1d95" }}>{c.val}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: "#374151", marginTop: 2 }}>{c.title}</div>
            <div style={{ fontSize: 12, color: "#9ca3af", marginTop: 4 }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div style={{ background: "#fff", borderRadius: 12, padding: 24, marginBottom: 20, border: "1.5px solid #ede9fe" }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, color: "#1e1b4b", marginTop: 0, marginBottom: 16 }}>Quick Start</h2>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          {[
            { label: "🔍 Scan my CV",          to: "/ats",       bg: "#7c3aed" },
            { label: "📄 Build a new CV",       to: "/cv",        bg: "#0891b2" },
            { label: "🎤 Practice Interview",   to: "/interview", bg: "#059669" },
          ].map(a => (
            <button key={a.label} onClick={() => navigate(a.to)} style={{
              background: a.bg, color: "#fff", border: "none", borderRadius: 8,
              padding: "10px 18px", fontSize: 14, fontWeight: 500, cursor: "pointer",
            }}>
              {a.label}
            </button>
          ))}
        </div>
      </div>

      {/* Last ATS scan */}
      {lastScan && (
        <div style={{ background: "#fff", borderRadius: 12, padding: 24, border: "1.5px solid #ede9fe" }}>
          <h2 style={{ fontSize: 16, fontWeight: 600, color: "#1e1b4b", marginTop: 0, marginBottom: 12 }}>Last ATS Scan</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{
                fontSize: 36, fontWeight: 800,
                color: lastScan.ats_score >= 70 ? "#16a34a" : lastScan.ats_score >= 50 ? "#d97706" : "#dc2626",
              }}>
                {lastScan.ats_score}
              </div>
              <div style={{ fontSize: 12, color: "#6b7280" }}>ATS Score</div>
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 14, color: "#374151", margin: 0 }}>{lastScan.summary}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                {lastScan.missing_keywords?.slice(0, 5).map((kw, i) => (
                  <span key={i} style={{
                    fontSize: 11, padding: "3px 8px", borderRadius: 20,
                    background: "#fee2e2", color: "#dc2626",
                  }}>{kw}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
