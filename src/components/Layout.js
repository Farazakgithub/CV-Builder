import React, { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const nav = [
  { to: "/",         icon: "🏠", label: "Dashboard"     },
  { to: "/ats",      icon: "🔍", label: "ATS Scanner"   },
  { to: "/cv",       icon: "📄", label: "CV Builder"    },
  { to: "/mycvs",    icon: "📂", label: "My CVs"        },
  { to: "/interview",icon: "🎤", label: "Mock Interview"},
  { to: "/pricing",  icon: "👑", label: "Upgrade / Plans"},
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = () => { logout(); navigate("/login"); };

  const getPlanStyleAndLabel = () => {
    switch (user?.plan) {
      case "creative":
        return {
          background: "linear-gradient(135deg, #ec4899, #f43f5e)",
          label: "🔥 Creative",
        };
      case "premium":
        return {
          background: "#7c3aed",
          label: "⭐ Premium",
        };
      case "pro": // legacy compatibility
        return {
          background: "#7c3aed",
          label: "⭐ Pro",
        };
      default:
        return {
          background: "#6b7280",
          label: "Free",
        };
    }
  };

  const planStyle = getPlanStyleAndLabel();

  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "system-ui, sans-serif" }}>

      {/* ── Sidebar ── */}
      <aside style={{
        width: 220, background: "#4c1d95", display: "flex",
        flexDirection: "column", padding: "24px 0", flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ padding: "0 20px 24px", borderBottom: "1px solid #6d28d9" }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: "#fff" }}>CV Pakistan</div>
          <div style={{ fontSize: 12, color: "#a78bfa", marginTop: 2 }}>AI Career Assistant</div>
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1, padding: "16px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
          {nav.map(n => (
            <NavLink key={n.to} to={n.to} end={n.to === "/"}
              style={({ isActive }) => ({
                display: "flex", alignItems: "center", gap: 10, padding: "10px 12px",
                borderRadius: 8, textDecoration: "none", fontSize: 14, fontWeight: 500,
                color: isActive ? "#fff" : "#c4b5fd",
                background: isActive ? "rgba(255,255,255,0.15)" : "transparent",
              })}>
                <span>{n.icon}</span> {n.label}
            </NavLink>
          ))}
        </nav>

        {/* User info */}
        <div style={{ padding: "16px 20px", borderTop: "1px solid #6d28d9" }}>
          <div style={{ fontSize: 13, color: "#c4b5fd", marginBottom: 4 }}>👤 {user?.name}</div>
          <div style={{
            display: "inline-block", fontSize: 11, padding: "3px 10px", borderRadius: 20,
            background: planStyle.background, color: "#fff", marginBottom: 10, fontWeight: 600
          }}>
            {planStyle.label}
          </div>
          <button onClick={handleLogout} style={{
            display: "block", width: "100%", padding: "8px", fontSize: 13,
            background: "rgba(255,255,255,0.1)", color: "#e9d5ff", border: "none",
            borderRadius: 6, cursor: "pointer",
          }}>
            Logout
          </button>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main style={{ flex: 1, background: "#f5f3ff", overflowY: "auto" }}>
        <Outlet />
      </main>
    </div>
  );
}