import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

export default function LoginPage() {
  const [tab,      setTab]      = useState("login");
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const { login, register }     = useAuth();
  const navigate                = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email) return toast.error("Email required");

    if (tab === "register") {
      if (!name) return toast.error("Name required");
      register(name, email, password);
      toast.success(`Welcome, ${name}! 🎉`);
      navigate("/");
    } else {
      const user = login(email);
      if (!user) {
        toast.error("Account not found — please register first");
      } else {
        toast.success(`Welcome back, ${user.name}!`);
        navigate("/");
      }
    }
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center",
      justifyContent: "center", background: "linear-gradient(135deg,#4c1d95,#7c3aed)",
      fontFamily: "system-ui, sans-serif",
    }}>
      <div style={{
        background: "#fff", borderRadius: 16, padding: "36px 32px",
        width: "100%", maxWidth: 400, boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
      }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ fontSize: 32, marginBottom: 6 }}>📄</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#1e1b4b", margin: 0 }}>CV Pakistan</h1>
          <p style={{ fontSize: 13, color: "#6b7280", marginTop: 4 }}>AI-powered Career Assistant</p>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", background: "#f3f4f6", borderRadius: 8, padding: 3, marginBottom: 24 }}>
          {["login","register"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex: 1, padding: "8px 0", border: "none", borderRadius: 6, cursor: "pointer",
              fontSize: 14, fontWeight: 500, transition: "all .2s",
              background: tab === t ? "#fff" : "transparent",
              color: tab === t ? "#7c3aed" : "#6b7280",
              boxShadow: tab === t ? "0 1px 4px rgba(0,0,0,0.1)" : "none",
            }}>
              {t === "login" ? "Sign In" : "Register"}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {tab === "register" && (
            <div>
              <label style={lbl}>Full Name</label>
              <input style={inp} value={name} onChange={e => setName(e.target.value)} placeholder="Faraz Ali Khan" />
            </div>
          )}
          <div>
            <label style={lbl}>Email</label>
            <input style={inp} type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div>
            <label style={lbl}>Password</label>
            <input style={inp} type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 6 characters" />
          </div>
          <button type="submit" style={{
            background: "#7c3aed", color: "#fff", border: "none", borderRadius: 8,
            padding: "12px", fontSize: 15, fontWeight: 600, cursor: "pointer", marginTop: 4,
          }}>
            {tab === "login" ? "Sign In →" : "Create Account →"}
          </button>
        </form>

        <p style={{ textAlign: "center", fontSize: 12, color: "#9ca3af", marginTop: 20 }}>
          🔒 Data saved locally on your device only
        </p>
      </div>
    </div>
  );
}

const lbl = { display: "block", fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 5 };
const inp  = {
  width: "100%", border: "1.5px solid #e5e7eb", borderRadius: 8, padding: "10px 12px",
  fontSize: 14, outline: "none", boxSizing: "border-box", color: "#111",
  transition: "border-color .2s",
};
