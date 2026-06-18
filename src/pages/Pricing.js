import React, { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import PricingModal from "../components/PricingModal";

export default function Pricing() {
  const { user, upgradePlan } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [targetPlan, setTargetPlan] = useState("premium");

  const handleUpgradeClick = (plan) => {
    setTargetPlan(plan);
    setModalOpen(true);
  };

  const handleDowngrade = () => {
    upgradePlan("free");
    toast.success("Account reverted to Free tier successfully.");
  };

  const PLANS = [
    {
      id: "free",
      name: "Free Tier",
      price: "Rs. 0",
      period: "lifetime",
      color: "#6b7280",
      desc: "Perfect for a quick, simple standard CV.",
      features: [
        "📂 Classic & Minimal Templates",
        "🔍 Limit: 3 ATS scans per month",
        "🎤 Limit: 2 Mock Interviews total",
        "❌ AI Auto-Writer locked",
        "📋 Standard response speeds",
      ],
      isCurrent: user?.plan === "free" || !user?.plan,
    },
    {
      id: "premium",
      name: "Premium SaaS",
      price: "Rs. 499",
      period: "month",
      color: "#7c3aed",
      desc: "Perfect for serious job seekers targeted at top local companies.",
      features: [
        "📂 Classic, Minimal, Modern & Executive Templates",
        "🔍 Unlimited ATS CV Scans",
        "🎤 Unlimited AI Mock Interviews",
        "❌ AI Auto-Writer locked",
        "⚡ Faster AI response times",
      ],
      isCurrent: user?.plan === "premium",
    },
    {
      id: "creative",
      name: "Creative Ultimate",
      price: "Rs. 999",
      period: "month",
      color: "linear-gradient(135deg, #ec4899, #f43f5e, #e11d48)",
      desc: "Get noticed with creative styles and instant AI generation.",
      features: [
        "📂 All templates (including bold Creative template)",
        "✨ AI Auto-Writer (Generate full A4 CV with 2 sentences)",
        "🔍 Unlimited ATS CV Scans",
        "🎤 Unlimited AI Mock Interviews",
        "🔥 Priority AI resources & support",
      ],
      isCurrent: user?.plan === "creative",
    }
  ];

  return (
    <div style={{ padding: 32, maxWidth: 1000, margin: "0 auto", fontFamily: "system-ui, sans-serif" }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: 40 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, color: "#1e1b4b", margin: "0 0 10px 0" }}>
          Simple Tiers, Ultimate Outcomes 🚀
        </h1>
        <p style={{ color: "#6b7280", fontSize: 15, margin: 0 }}>
          Choose a plan that fits your career goals. All subscriptions can be simulated for free.
        </p>
      </div>

      {/* Pricing Cards Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
        {PLANS.map(p => (
          <div key={p.id} style={{
            background: "#fff",
            borderRadius: 16,
            padding: 32,
            border: p.isCurrent ? "2.5px solid #7c3aed" : "1.5px solid #ede9fe",
            boxShadow: p.isCurrent ? "0 10px 30px rgba(124, 58, 237, 0.08)" : "0 4px 12px rgba(124, 58, 237, 0.02)",
            position: "relative",
            display: "flex",
            flexDirection: "column",
            transition: "all 0.2s",
          }}>
            {p.isCurrent && <span style={ACTIVE_BADGE}>Active Plan</span>}
            
            <h3 style={{ margin: "0 0 8px 0", fontSize: 20, fontWeight: 700, color: "#1e1b4b" }}>{p.name}</h3>
            
            <div style={{ marginBottom: 16 }}>
              <span style={{ fontSize: 32, fontWeight: 800, color: "#4c1d95" }}>{p.price}</span>
              <span style={{ color: "#6b7280", fontSize: 14 }}> / {p.period}</span>
            </div>
            
            <p style={{ fontSize: 13, color: "#6b7280", margin: "0 0 24px 0", lineHeight: 1.5, height: 40 }}>
              {p.desc}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 32 }}>
              {p.features.map((f, i) => (
                <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13.5, color: "#374151" }}>
                  <span>{f}</span>
                </div>
              ))}
            </div>

            {p.isCurrent ? (
              <button disabled style={CURRENT_BTN}>
                Your Current Tier
              </button>
            ) : p.id === "free" ? (
              <button onClick={handleDowngrade} style={DOWNGRADE_BTN}>
                Downgrade to Free
              </button>
            ) : (
              <button
                onClick={() => handleUpgradeClick(p.id)}
                style={{
                  ...CTA_BTN,
                  background: typeof p.color === "string" && p.color.includes("gradient") ? p.color : p.color,
                }}
              >
                Upgrade to {p.id === "premium" ? "Premium" : "Creative"}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Trust elements */}
      <div style={{ marginTop: 48, textAlign: "center", background: "#f5f3ff", borderRadius: 12, padding: "24px 20px" }}>
        <p style={{ margin: "0 0 8px 0", fontWeight: 700, color: "#4c1d95", fontSize: 14 }}>
          🛡️ Simulated Payment Safe Zone
        </p>
        <p style={{ margin: 0, color: "#6b7280", fontSize: 12.5 }}>
          This application operates purely locally in your web browser. When you upgrade, you can fill any dummy data to experience premium SaaS subscription perks instantaneously.
        </p>
      </div>

      {/* pricing modal */}
      <PricingModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        targetPlan={targetPlan}
      />
    </div>
  );
}

// ── Styles ──
const ACTIVE_BADGE = {
  position: "absolute",
  top: -12,
  right: 24,
  background: "#7c3aed",
  color: "#fff",
  fontSize: 11,
  fontWeight: 700,
  padding: "3px 12px",
  borderRadius: 20,
};

const CTA_BTN = {
  marginTop: "auto",
  width: "100%",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  padding: "13px 0",
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
  transition: "all 0.15s",
};

const CURRENT_BTN = {
  marginTop: "auto",
  width: "100%",
  background: "#f3f4f6",
  color: "#9ca3af",
  border: "1.5px solid #e5e7eb",
  borderRadius: 10,
  padding: "12px 0",
  fontSize: 14,
  fontWeight: 600,
  cursor: "not-allowed",
};

const DOWNGRADE_BTN = {
  marginTop: "auto",
  width: "100%",
  background: "none",
  color: "#4b5563",
  border: "1.5px solid #d1d5db",
  borderRadius: 10,
  padding: "12px 0",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer",
  transition: "all 0.15s",
};
