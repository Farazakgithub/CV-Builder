import React, { useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function PricingModal({ isOpen, onClose, targetPlan = "premium" }) {
  const { user, upgradePlan } = useAuth();
  const [checkoutPlan, setCheckoutPlan] = useState(null); // 'premium' | 'creative'
  const [paymentStep, setPaymentStep] = useState("plans"); // 'plans' | 'checkout' | 'processing' | 'success'
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardName, setCardName] = useState("");

  if (!isOpen) return null;

  const handleSelectPlan = (plan) => {
    setCheckoutPlan(plan);
    setPaymentStep("checkout");
  };

  const handlePayment = (e) => {
    e.preventDefault();
    if (!cardNumber || !cardExpiry || !cardCvv || !cardName) {
      return toast.error("Please fill in all card details.");
    }
    setPaymentStep("processing");
    setTimeout(() => {
      upgradePlan(checkoutPlan);
      setPaymentStep("success");
      toast.success(`Welcome to ${checkoutPlan.toUpperCase()} Tier! 🎉`);
    }, 1800);
  };

  const PLANS = [
    {
      id: "premium",
      name: "👑 Premium Plan",
      price: "Rs. 499",
      period: "month",
      color: "#7c3aed",
      desc: "Perfect for active job seekers looking for standard corporate roles.",
      features: [
        "🔓 Unlock Modern & Executive Templates",
        "🔍 Unlimited ATS CV Scans",
        "🎤 Unlimited AI Mock Interviews",
        "⚡ Faster AI response times",
      ],
      disabled: user?.plan === "premium" || user?.plan === "creative",
      badge: user?.plan === "premium" ? "Current Plan" : user?.plan === "creative" ? "Included" : null
    },
    {
      id: "creative",
      name: "🚀 Creative Plan",
      price: "Rs. 999",
      period: "month",
      color: "linear-gradient(135deg, #ec4899, #f43f5e, #e11d48)",
      desc: "Ultimate power-pack for premium branding and AI-assisted automation.",
      features: [
        "🔓 Unlock Creative Templates",
        "✨ Unlocks AI Auto-Writer (1-Page CV Maker)",
        "🔍 Unlimited ATS CV Scans",
        "🎤 Unlimited AI Mock Interviews",
        "🔥 Priority AI resources & support",
      ],
      disabled: user?.plan === "creative",
      badge: user?.plan === "creative" ? "Current Plan" : null
    }
  ];

  return (
    <div style={OVERLAY} onClick={onClose}>
      <div style={MODAL} onClick={e => e.stopPropagation()}>
        {/* Close Button */}
        <button onClick={onClose} style={CLOSE_BTN}>✕</button>

        {paymentStep === "plans" && (
          <div>
            <div style={{ textAlign: "center", marginBottom: 24 }}>
              <span style={{ fontSize: 40 }}>👑</span>
              <h2 style={TITLE}>Upgrade Your Account</h2>
              <p style={SUB}>Unlock premium templates, unlimited tools, and AI automation to stand out.</p>
            </div>

            <div style={PLANS_GRID}>
              {PLANS.map(p => (
                <div key={p.id} style={{
                  ...PLAN_CARD,
                  borderColor: p.id === targetPlan ? "#7c3aed" : "#ede9fe",
                  boxShadow: p.id === targetPlan ? "0 10px 25px -5px rgba(124, 58, 237, 0.15)" : "none"
                }}>
                  {p.id === targetPlan && <span style={RECOMMENDED_BADGE}>Recommended</span>}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#1e1b4b" }}>{p.name}</h3>
                    {p.badge && <span style={PLAN_BADGE}>{p.badge}</span>}
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <span style={{ fontSize: 28, fontWeight: 800, color: "#4c1d95" }}>{p.price}</span>
                    <span style={{ color: "#6b7280", fontSize: 13 }}> / {p.period}</span>
                  </div>
                  <p style={{ fontSize: 12, color: "#6b7280", margin: "0 0 16px 0", lineHeight: 1.4 }}>{p.desc}</p>
                  
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 20 }}>
                    {p.features.map((f, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#374151" }}>
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handleSelectPlan(p.id)}
                    disabled={p.disabled}
                    style={{
                      ...UPGRADE_BTN,
                      background: typeof p.color === "string" && p.color.includes("gradient") ? p.color : p.color,
                      opacity: p.disabled ? 0.6 : 1,
                      cursor: p.disabled ? "not-allowed" : "pointer"
                    }}
                  >
                    {p.disabled ? "Active" : `Upgrade to ${p.id === "premium" ? "Premium" : "Creative"}`}
                  </button>
                </div>
              ))}
            </div>
            
            <p style={{ textAlign: "center", fontSize: 11, color: "#9ca3af", marginTop: 18 }}>
              🔒 Simulated payment system. No real money will be charged.
            </p>
          </div>
        )}

        {paymentStep === "checkout" && (
          <div>
            <button onClick={() => setPaymentStep("plans")} style={BACK_BTN}>← Back to plans</button>
            <div style={{ textAlign: "center", marginBottom: 20 }}>
              <h2 style={{ ...TITLE, fontSize: 20 }}>Simulated Secure Checkout</h2>
              <p style={SUB}>Enter any details to complete the upgrade to <strong>{checkoutPlan.toUpperCase()}</strong></p>
            </div>

            <form onSubmit={handlePayment} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Card Visualization */}
              <div style={CREDIT_CARD_VISUAL(checkoutPlan === "creative")}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>CV PAKISTAN SAAS</span>
                  <span style={{ fontSize: 20 }}>💳</span>
                </div>
                <div style={{ margin: "24px 0 12px 0", fontSize: 19, letterSpacing: 2, fontFamily: "monospace" }}>
                  {cardNumber || "•••• •••• •••• ••••"}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, textTransform: "uppercase" }}>
                  <div>
                    <div style={{ opacity: 0.7, fontSize: 9 }}>Card Holder</div>
                    <div>{cardName || "YOUR NAME"}</div>
                  </div>
                  <div>
                    <div style={{ opacity: 0.7, fontSize: 9 }}>Expires</div>
                    <div>{cardExpiry || "MM/YY"}</div>
                  </div>
                </div>
              </div>

              <div>
                <label style={LBL}>Name on Card</label>
                <input
                  required
                  style={INP}
                  value={cardName}
                  onChange={e => setCardName(e.target.value.toUpperCase())}
                  placeholder="FARAZ ALI KHAN"
                />
              </div>

              <div>
                <label style={LBL}>Card Number</label>
                <input
                  required
                  maxLength={19}
                  style={INP}
                  value={cardNumber}
                  onChange={e => {
                    const v = e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim();
                    setCardNumber(v);
                  }}
                  placeholder="4242 4242 4242 4242"
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div>
                  <label style={LBL}>Expiry Date</label>
                  <input
                    required
                    maxLength={5}
                    style={INP}
                    value={cardExpiry}
                    onChange={e => {
                      let v = e.target.value.replace(/\D/g, "");
                      if (v.length > 2) v = v.substring(0, 2) + "/" + v.substring(2, 4);
                      setCardExpiry(v);
                    }}
                    placeholder="MM/YY"
                  />
                </div>
                <div>
                  <label style={LBL}>CVV</label>
                  <input
                    required
                    maxLength={3}
                    type="password"
                    style={INP}
                    value={cardCvv}
                    onChange={e => setCardCvv(e.target.value.replace(/\D/g, ""))}
                    placeholder="•••"
                  />
                </div>
              </div>

              <button type="submit" style={PAY_BTN}>
                Confirm Simulated Payment & Upgrade
              </button>
            </form>
          </div>
        )}

        {paymentStep === "processing" && (
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <div style={SPINNER} />
            <h3 style={{ fontSize: 18, color: "#1e1b4b", marginTop: 24, marginBottom: 8 }}>Processing Simulated Payment</h3>
            <p style={{ color: "#6b7280", margin: 0, fontSize: 13 }}>Please do not close this modal or refresh the page...</p>
          </div>
        )}

        {paymentStep === "success" && (
          <div style={{ textAlign: "center", padding: "30px 0" }}>
            <span style={{ fontSize: 64 }}>🎉</span>
            <h2 style={{ ...TITLE, color: "#16a34a", marginTop: 16 }}>Upgrade Successful!</h2>
            <p style={{ ...SUB, marginBottom: 24 }}>
              Your account has been upgraded to <strong>{checkoutPlan.toUpperCase()}</strong>.
              All premium benefits and features are now available to you!
            </p>
            <button onClick={onClose} style={SUCCESS_CLOSE_BTN}>
              Let's Build!
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Styles ──
const OVERLAY = {
  position: "fixed",
  inset: 0,
  background: "rgba(15, 12, 30, 0.6)",
  backdropFilter: "blur(4px)",
  zIndex: 1100,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};

const MODAL = {
  background: "#fff",
  borderRadius: 20,
  width: "100%",
  maxWidth: 680,
  padding: "36px 32px",
  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
  position: "relative",
  fontFamily: "system-ui, sans-serif",
  animation: "modalFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
};

const CLOSE_BTN = {
  position: "absolute",
  right: 20,
  top: 20,
  background: "#f3f4f6",
  color: "#4b5563",
  border: "none",
  borderRadius: "50%",
  width: 32,
  height: 32,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  fontSize: 12,
  fontWeight: 600,
  transition: "all 0.15s",
};

const BACK_BTN = {
  background: "none",
  border: "none",
  color: "#7c3aed",
  cursor: "pointer",
  fontSize: 13,
  fontWeight: 600,
  padding: 0,
  marginBottom: 16,
};

const TITLE = {
  fontSize: 24,
  fontWeight: 800,
  color: "#1e1b4b",
  margin: "0 0 6px 0",
};

const SUB = {
  fontSize: 14,
  color: "#6b7280",
  margin: 0,
};

const PLANS_GRID = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: 20,
  marginTop: 10,
};

const PLAN_CARD = {
  background: "#fff",
  borderRadius: 16,
  padding: 24,
  border: "2px solid",
  position: "relative",
  display: "flex",
  flexDirection: "column",
};

const RECOMMENDED_BADGE = {
  position: "absolute",
  top: -12,
  left: 24,
  background: "#7c3aed",
  color: "#fff",
  fontSize: 10,
  fontWeight: 700,
  textTransform: "uppercase",
  padding: "3px 10px",
  borderRadius: 20,
  letterSpacing: 0.5,
};

const PLAN_BADGE = {
  background: "#f3f4f6",
  color: "#4b5563",
  fontSize: 11,
  fontWeight: 600,
  padding: "2px 8px",
  borderRadius: 12,
};

const UPGRADE_BTN = {
  marginTop: "auto",
  width: "100%",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  padding: "11px 0",
  fontSize: 13,
  fontWeight: 700,
  transition: "all 0.15s",
};

const LBL = {
  display: "block",
  fontSize: 12,
  fontWeight: 600,
  color: "#374151",
  marginBottom: 5,
};

const INP = {
  width: "100%",
  border: "1.5px solid #e5e7eb",
  borderRadius: 8,
  padding: "10px 12px",
  fontSize: 14,
  outline: "none",
  boxSizing: "border-box",
  color: "#111",
};

const PAY_BTN = {
  width: "100%",
  background: "#7c3aed",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  padding: "13px 0",
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
  marginTop: 10,
};

const SUCCESS_CLOSE_BTN = {
  background: "#10b981",
  color: "#fff",
  border: "none",
  borderRadius: 10,
  padding: "12px 36px",
  fontSize: 14,
  fontWeight: 700,
  cursor: "pointer",
};

const CREDIT_CARD_VISUAL = (isCreative) => ({
  background: isCreative
    ? "linear-gradient(135deg, #ec4899, #f43f5e, #e11d48)"
    : "linear-gradient(135deg, #7c3aed, #4c1d95)",
  color: "#fff",
  borderRadius: 14,
  padding: 20,
  boxShadow: "0 10px 20px rgba(0, 0, 0, 0.1)",
  marginBottom: 10,
  fontFamily: "system-ui, sans-serif",
});

const SPINNER = {
  margin: "0 auto",
  width: 48,
  height: 48,
  border: "4px solid #f3f4f6",
  borderTop: "4px solid #7c3aed",
  borderRadius: "50%",
  animation: "spin 1s linear infinite",
};

// Add standard styles dynamically or inline
const styleTag = document.createElement("style");
styleTag.innerHTML = `
  @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
  @keyframes modalFadeIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
`;
document.head.appendChild(styleTag);
