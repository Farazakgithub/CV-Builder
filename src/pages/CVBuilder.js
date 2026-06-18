import React, { useState } from "react";
import toast from "react-hot-toast";
import { askGroq, parseJSON } from "../utils/groq";
import { storage, uid } from "../utils/storage";
import { useAuth } from "../context/AuthContext";
import PricingModal from "../components/PricingModal";

const SYSTEM = `You are a professional CV writer for the Pakistani job market.
Write concise, ATS-friendly CVs. Reply ONLY in valid JSON — no markdown, no extra text.
Format:
{
  "professional_summary": "2-3 impactful sentences",
  "experience_bullets": { "Job Title at Company (Year-Year)": ["bullet 1","bullet 2","bullet 3"] },
  "skills_categorized": { "Technical": [], "Soft Skills": [], "Tools & Software": [] },
  "ats_keywords": ["keyword1","keyword2","keyword3"],
  "ats_score": 85
}`;

const AUTO_WRITE_SYSTEM = `You are an expert AI CV Writer for the Pakistani job market.
Your task is to take a user's target role and a brief, raw bio containing sparse career details, and write a complete, professional, highly polished, ATS-friendly single-page CV.
You MUST reply ONLY in valid JSON — no markdown, no conversational text.
Format:
{
  "professional_summary": "2-3 highly impactful sentences tailored to the target role",
  "experience_bullets": {
    "Job Title at Company (Year-Year)": [
      "Action-oriented bullet point with achievements & metrics.",
      "Action-oriented bullet point describing key responsibilities.",
      "Action-oriented bullet point using industry-standard tools."
    ]
  },
  "skills_categorized": {
    "Technical": ["skill1","skill2","skill3"],
    "Soft Skills": ["skill1","skill2"],
    "Tools & Software": ["tool1","tool2"]
  },
  "education_formatted": "Degree Name, Institution Name, Year (e.g. BS Computer Science, FAST Karachi, 2024)",
  "ats_keywords": ["keyword1","keyword2","keyword3"],
  "ats_score": 85
}`;

const BLANK = {
  name:"", email:"", phone:"", city:"", linkedin:"", github:"",
  title:"", objective:"", education:"", experience:"", skills:""
};

const TEMPLATES = [
  {
    id:"classic", name:"Classic", plan:"free",
    desc:"Clean serif — best for banking, law & corporate",
    preview: { bg:"#1e3a5f", accent:"#2563eb", style:"serif" },
    colors: ["#1e3a5f","#0f2240","#7c2d12","#14532d","#3b0764"],
  },
  {
    id:"modern", name:"Modern", plan:"premium",
    desc:"Purple sidebar — best for tech & startups",
    preview: { bg:"#4c1d95", accent:"#7c3aed", style:"sans" },
    colors: ["#4c1d95","#1e3a5f","#0f172a","#134e4a","#4a1942"],
  },
  {
    id:"minimal", name:"Minimal", plan:"free",
    desc:"Green-accent — elegant, works for any industry",
    preview: { bg:"#111827", accent:"#059669", style:"sans" },
    colors: ["#059669","#2563eb","#dc2626","#d97706","#7c3aed"],
  },
  {
    id:"executive", name:"Executive", plan:"premium",
    desc:"Gold accents — senior roles & C-suite positions",
    preview: { bg:"#1c1917", accent:"#ca8a04", style:"serif" },
    colors: ["#ca8a04","#b45309","#92400e","#78350f","#44403c"],
  },
  {
    id:"creative", name:"Creative", plan:"creative",
    desc:"Bold & colorful — design, media & marketing roles",
    preview: { bg:"#0f172a", accent:"#e11d48", style:"display" },
    colors: ["#e11d48","#7c3aed","#0891b2","#059669","#ea580c"],
  },
];

/* ─── TEMPLATE: Classic ──────────────────────────────────── */
function ClassicCV({ form, ai, color }) {
  const c = color || "#1e3a5f";
  const S = ({ title, children }) => (
    <div style={{ marginBottom:9 }}>
      <h3 style={{ fontSize:9.5, fontWeight:700, color:c, textTransform:"uppercase",
        letterSpacing:1.8, margin:"0 0 4px", borderBottom:`1.5px solid ${c}`, paddingBottom:2 }}>{title}</h3>
      {children}
    </div>
  );
  return (
    <div id="cv-preview" style={{ fontFamily:"'Times New Roman',Georgia,serif", padding:"28px 38px",
      background:"#fff", color:"#111", minHeight:"auto", fontSize:12, lineHeight:1.55 }}>
      <div style={{ borderBottom:`3px solid ${c}`, paddingBottom:14, marginBottom:22 }}>
        <h1 style={{ fontSize:22, fontWeight:700, color:c, margin:"0 0 3px", letterSpacing:0.3 }}>{form.name||"Your Name"}</h1>
        <p style={{ fontSize:13, fontWeight:600, color:"#444", margin:"0 0 6px" }}>{form.title||"Job Title"}</p>
        <p style={{ fontSize:11.5, color:"#666", margin:0 }}>
          {[form.email, form.phone, form.city, form.linkedin&&`in: ${form.linkedin}`, form.github&&`github.com/${form.github}`].filter(Boolean).join("  |  ")}
        </p>
      </div>
      {ai?.professional_summary && <S title="Professional Summary"><p style={{ margin:0, textAlign:"justify" }}>{ai.professional_summary}</p></S>}
      {(form.experience||ai?.experience_bullets) && (
        <S title="Work Experience">
          {ai?.experience_bullets
            ? Object.entries(ai.experience_bullets).map(([job,bullets])=>(
                <div key={job} style={{ marginBottom:12 }}>
                  <strong style={{ fontSize:13 }}>{job}</strong>
                  <ul style={{ margin:"4px 0 0 18px", padding:0 }}>{bullets.map((b,i)=><li key={i} style={{ marginBottom:2 }}>{b}</li>)}</ul>
                </div>
              ))
            : <p style={{ margin:0 }}>{form.experience}</p>}
        </S>
      )}
      {form.education && <S title="Education"><p style={{ margin:0 }}>{form.education}</p></S>}
      {ai?.skills_categorized && (
        <S title="Skills">
          {Object.entries(ai.skills_categorized).map(([cat,skills])=>skills.length>0&&(
            <p key={cat} style={{ margin:"2px 0" }}><strong>{cat}:</strong> {skills.join(", ")}</p>
          ))}
        </S>
      )}
      {ai?.ats_keywords && (
        <S title="Keywords">
          <p style={{ margin:0, color:"#555" }}>{ai.ats_keywords.join(" · ")}</p>
        </S>
      )}
    </div>
  );
}

/* ─── TEMPLATE: Modern ───────────────────────────────────── */
function ModernCV({ form, ai, color }) {
  const c = color || "#4c1d95";
  const SR = ({ title, children }) => (
    <div style={{ marginBottom:18 }}>
      <h4 style={{ fontSize:9.5, fontWeight:700, color:"rgba(255,255,255,0.6)", textTransform:"uppercase",
        letterSpacing:1.5, margin:"0 0 8px", borderBottom:"1px solid rgba(255,255,255,0.15)", paddingBottom:4 }}>{title}</h4>
      {children}
    </div>
  );
  const SC = ({ title, children }) => (
    <div style={{ marginBottom:10 }}>
      <h3 style={{ fontSize:10, fontWeight:700, color:c, textTransform:"uppercase",
        letterSpacing:1.2, margin:"0 0 5px", borderBottom:`1.5px solid ${c}22`, paddingBottom:2 }}>{title}</h3>
      {children}
    </div>
  );
  return (
    <div id="cv-preview" style={{ fontFamily:"'Segoe UI',Arial,sans-serif", display:"flex", background:"#fff", minHeight:"auto", fontSize:12 }}>
      <div style={{ width:200, background:c, color:"#fff", padding:"24px 15px", flexShrink:0 }}>
        <div style={{ width:70, height:70, borderRadius:"50%", background:"rgba(255,255,255,0.15)",
          display:"flex", alignItems:"center", justifyContent:"center", fontSize:28, fontWeight:700, marginBottom:14 }}>
          {form.name?.[0]||"?"}
        </div>
        <h1 style={{ fontSize:17, fontWeight:700, margin:"0 0 3px", lineHeight:1.3 }}>{form.name||"Your Name"}</h1>
        <p style={{ fontSize:11.5, color:"rgba(255,255,255,0.65)", margin:"0 0 22px" }}>{form.title||"Job Title"}</p>
        <SR title="Contact">
          {form.email&&<p style={{ margin:"3px 0", fontSize:11.5, wordBreak:"break-all" }}>✉ {form.email}</p>}
          {form.phone&&<p style={{ margin:"3px 0", fontSize:11.5 }}>📞 {form.phone}</p>}
          {form.city &&<p style={{ margin:"3px 0", fontSize:11.5 }}>📍 {form.city}</p>}
          {form.linkedin&&<p style={{ margin:"3px 0", fontSize:11.5 }}>🔗 {form.linkedin}</p>}
          {form.github&&<p style={{ margin:"3px 0", fontSize:11.5 }}>⌨ {form.github}</p>}
        </SR>
        {ai?.skills_categorized&&(
          <SR title="Skills">
            {Object.entries(ai.skills_categorized).map(([cat,skills])=>skills.length>0&&(
              <div key={cat} style={{ marginBottom:9 }}>
                <p style={{ fontSize:9.5, fontWeight:700, color:"rgba(255,255,255,0.5)", margin:"0 0 3px", textTransform:"uppercase" }}>{cat}</p>
                {skills.map((s,i)=><p key={i} style={{ fontSize:11.5, margin:"1px 0", color:"rgba(255,255,255,0.85)" }}>• {s}</p>)}
              </div>
            ))}
          </SR>
        )}
      </div>
      <div style={{ flex:1, padding:"24px 22px", lineHeight:1.55 }}>
        {ai?.professional_summary&&<SC title="About Me"><p style={{ margin:0, color:"#374151", textAlign:"justify" }}>{ai.professional_summary}</p></SC>}
        {(form.experience||ai?.experience_bullets)&&(
          <SC title="Experience">
            {ai?.experience_bullets
              ? Object.entries(ai.experience_bullets).map(([job,bullets])=>(
                  <div key={job} style={{ marginBottom:13 }}>
                    <strong style={{ color:"#1e1b4b", fontSize:13 }}>{job}</strong>
                    <ul style={{ margin:"4px 0 0 16px", padding:0, color:"#374151" }}>{bullets.map((b,i)=><li key={i} style={{ marginBottom:2 }}>{b}</li>)}</ul>
                  </div>
                ))
              : <p style={{ color:"#374151", margin:0 }}>{form.experience}</p>}
          </SC>
        )}
        {form.education&&<SC title="Education"><p style={{ color:"#374151", margin:0 }}>{form.education}</p></SC>}
      </div>
    </div>
  );
}

/* ─── TEMPLATE: Minimal ──────────────────────────────────── */
function MinimalCV({ form, ai, color }) {
  const c = color || "#059669";
  const S = ({ title, children }) => (
    <div style={{ marginBottom:10 }}>
      <h3 style={{ fontSize:10, fontWeight:700, color:"#111", margin:"0 0 5px",
        borderLeft:`3px solid ${c}`, paddingLeft:8 }}>{title}</h3>
      {children}
    </div>
  );
  return (
    <div id="cv-preview" style={{ fontFamily:"Arial,sans-serif", padding:"28px 38px",
      background:"#fff", color:"#111", minHeight:"auto", fontSize:12, lineHeight:1.55 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end",
        borderBottom:`2px solid #111`, paddingBottom:12, marginBottom:22 }}>
        <div>
          <h1 style={{ fontSize:26, fontWeight:700, margin:"0 0 2px" }}>{form.name||"Your Name"}</h1>
          <p style={{ margin:0, color:c, fontWeight:600, fontSize:13 }}>{form.title||"Job Title"}</p>
        </div>
        <div style={{ textAlign:"right", fontSize:11.5, color:"#555", lineHeight:1.9 }}>
          {form.email&&<div>{form.email}</div>}
          {form.phone&&<div>{form.phone}</div>}
          {form.city &&<div>{form.city}</div>}
          {form.linkedin&&<div style={{ color:c }}>in/{form.linkedin}</div>}
        </div>
      </div>
      {ai?.professional_summary&&<S title="Summary"><p style={{ margin:0, color:"#374151", textAlign:"justify" }}>{ai.professional_summary}</p></S>}
      {(form.experience||ai?.experience_bullets)&&(
        <S title="Experience">
          {ai?.experience_bullets
            ? Object.entries(ai.experience_bullets).map(([job,bullets])=>(
                <div key={job} style={{ marginBottom:13 }}>
                  <strong style={{ fontSize:13 }}>{job}</strong>
                  <ul style={{ margin:"4px 0 0 16px", padding:0, color:"#374151" }}>{bullets.map((b,i)=><li key={i} style={{ marginBottom:2 }}>{b}</li>)}</ul>
                </div>
              ))
            : <p style={{ margin:0, color:"#374151" }}>{form.experience}</p>}
        </S>
      )}
      {form.education&&<S title="Education"><p style={{ margin:0, color:"#374151" }}>{form.education}</p></S>}
      {ai?.skills_categorized&&(
        <S title="Skills">
          {Object.entries(ai.skills_categorized).map(([cat,skills])=>skills.length>0&&(
            <p key={cat} style={{ margin:"3px 0", color:"#374151" }}>
              <strong style={{ color:"#111" }}>{cat}: </strong>{skills.join(" · ")}
            </p>
          ))}
        </S>
      )}
    </div>
  );
}

/* ─── TEMPLATE: Executive ────────────────────────────────── */
function ExecutiveCV({ form, ai, color }) {
  const c = color || "#ca8a04";
  const S = ({ title, children }) => (
    <div style={{ marginBottom:10 }}>
      <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
        <div style={{ width:24, height:2, background:c }}/>
        <h3 style={{ fontSize:10, fontWeight:700, color:c, textTransform:"uppercase",
          letterSpacing:2.5, margin:0 }}>{title}</h3>
        <div style={{ flex:1, height:1, background:"#e7e5e4" }}/>
      </div>
      {children}
    </div>
  );
  return (
    <div id="cv-preview" style={{ fontFamily:"'Times New Roman',Georgia,serif",
      background:"#fff", color:"#1c1917", minHeight:"auto", fontSize:12, lineHeight:1.55 }}>
      {/* Header */}
      <div style={{ background:"#1c1917", color:"#fff", padding:"22px 38px", marginBottom:16 }}>
        <h1 style={{ fontSize:24, fontWeight:300, margin:"0 0 4px", letterSpacing:2, textTransform:"uppercase" }}>{form.name||"YOUR NAME"}</h1>
        <p style={{ fontSize:13, color:c, margin:"0 0 10px", letterSpacing:1.5, textTransform:"uppercase", fontWeight:600 }}>{form.title||"Job Title"}</p>
        <p style={{ fontSize:11.5, color:"rgba(255,255,255,0.6)", margin:0, letterSpacing:0.5 }}>
          {[form.email, form.phone, form.city, form.linkedin&&`LinkedIn: ${form.linkedin}`].filter(Boolean).join("   ·   ")}
        </p>
      </div>
      <div style={{ padding:"0 38px 24px" }}>
        {ai?.professional_summary&&(
          <S title="Executive Profile">
            <p style={{ margin:0, textAlign:"justify", fontStyle:"italic", color:"#44403c" }}>{ai.professional_summary}</p>
          </S>
        )}
        {(form.experience||ai?.experience_bullets)&&(
          <S title="Career History">
            {ai?.experience_bullets
              ? Object.entries(ai.experience_bullets).map(([job,bullets])=>(
                  <div key={job} style={{ marginBottom:14 }}>
                    <strong style={{ fontSize:13.5, color:"#1c1917" }}>{job}</strong>
                    <ul style={{ margin:"5px 0 0 18px", padding:0, color:"#57534e" }}>{bullets.map((b,i)=><li key={i} style={{ marginBottom:3 }}>{b}</li>)}</ul>
                  </div>
                ))
              : <p style={{ margin:0, color:"#57534e" }}>{form.experience}</p>}
          </S>
        )}
        {form.education&&<S title="Education"><p style={{ margin:0, color:"#57534e" }}>{form.education}</p></S>}
        {ai?.skills_categorized&&(
          <S title="Core Competencies">
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
              {Object.entries(ai.skills_categorized).map(([cat,skills])=>skills.length>0&&(
                <div key={cat}>
                  <p style={{ fontSize:10, fontWeight:700, color:c, textTransform:"uppercase", letterSpacing:1, margin:"0 0 3px" }}>{cat}</p>
                  <p style={{ margin:0, fontSize:12.5, color:"#57534e" }}>{skills.join(" · ")}</p>
                </div>
              ))}
            </div>
          </S>
        )}
      </div>
    </div>
  );
}

/* ─── TEMPLATE: Creative ─────────────────────────────────── */
function CreativeCV({ form, ai, color }) {
  const c = color || "#e11d48";
  const S = ({ title, children, icon }) => (
    <div style={{ marginBottom:18 }}>
      <h3 style={{ fontSize:11, fontWeight:800, color:"#0f172a", margin:"0 0 8px",
        display:"flex", alignItems:"center", gap:6 }}>
        <span style={{ width:22, height:22, background:c, borderRadius:4, display:"inline-flex",
          alignItems:"center", justifyContent:"center", fontSize:12, color:"#fff" }}>{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
  return (
    <div id="cv-preview" style={{ fontFamily:"'Segoe UI',Arial,sans-serif", background:"#fff", minHeight:"auto", fontSize:12 }}>
      {/* Bold top strip */}
      <div style={{ background:c, height:8 }}/>
      <div style={{ padding:"18px 34px 0" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:24 }}>
          <div>
            <h1 style={{ fontSize:30, fontWeight:900, color:"#0f172a", margin:"0 0 2px", letterSpacing:-0.5 }}>{form.name||"Your Name"}</h1>
            <p style={{ margin:0, fontSize:15, fontWeight:600, color:c }}>{form.title||"Job Title"}</p>
          </div>
          <div style={{ textAlign:"right", fontSize:12, color:"#475569", lineHeight:2 }}>
            {form.email&&<div>✉ {form.email}</div>}
            {form.phone&&<div>📞 {form.phone}</div>}
            {form.city&&<div>📍 {form.city}</div>}
            {form.linkedin&&<div style={{ color:c, fontWeight:600 }}>LinkedIn</div>}
          </div>
        </div>
        {/* Two-col layout */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 240px", gap:28 }}>
          <div>
            {ai?.professional_summary&&<S title="About" icon="★"><p style={{ margin:0, color:"#374151", lineHeight:1.75, textAlign:"justify" }}>{ai.professional_summary}</p></S>}
            {(form.experience||ai?.experience_bullets)&&(
              <S title="Experience" icon="◆">
                {ai?.experience_bullets
                  ? Object.entries(ai.experience_bullets).map(([job,bullets])=>(
                      <div key={job} style={{ marginBottom:14, borderLeft:`3px solid ${c}`, paddingLeft:12 }}>
                        <strong style={{ color:"#0f172a", fontSize:13 }}>{job}</strong>
                        <ul style={{ margin:"4px 0 0 0", padding:0, listStyle:"none" }}>
                          {bullets.map((b,i)=><li key={i} style={{ marginBottom:2, color:"#374151", paddingLeft:12, position:"relative" }}>
                            <span style={{ position:"absolute", left:0, color:c }}>›</span>{b}
                          </li>)}
                        </ul>
                      </div>
                    ))
                  : <p style={{ margin:0, color:"#374151" }}>{form.experience}</p>}
              </S>
            )}
          </div>
          <div>
            {form.education&&<S title="Education" icon="🎓"><p style={{ margin:0, color:"#374151", fontSize:12.5 }}>{form.education}</p></S>}
            {ai?.skills_categorized&&(
              <S title="Skills" icon="⚡">
                {Object.entries(ai.skills_categorized).map(([cat,skills])=>skills.length>0&&(
                  <div key={cat} style={{ marginBottom:10 }}>
                    <p style={{ fontSize:10, fontWeight:700, color:c, textTransform:"uppercase", letterSpacing:0.8, margin:"0 0 4px" }}>{cat}</p>
                    <div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>
                      {skills.map((s,i)=><span key={i} style={{ background:`${c}12`, color:c, fontSize:11, padding:"2px 7px", borderRadius:12, fontWeight:600 }}>{s}</span>)}
                    </div>
                  </div>
                ))}
              </S>
            )}
            {ai?.ats_keywords&&(
              <S title="Keywords" icon="🔍">
                <div style={{ display:"flex", flexWrap:"wrap", gap:3 }}>
                  {ai.ats_keywords.map((k,i)=><span key={i} style={{ background:"#f1f5f9", color:"#475569", fontSize:10.5, padding:"2px 6px", borderRadius:4 }}>{k}</span>)}
                </div>
              </S>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Main Component ─────────────────────────────────────── */
export default function CVBuilder() {
  const { user }               = useAuth();
  const [step,     setStep]    = useState("form");
  const [form,     setForm]    = useState(BLANK);
  const [ai,       setAI]      = useState(null);
  const [template, setTpl]     = useState("classic");
  const [color,    setColor]   = useState(null);
  const [loading,  setLoading] = useState(false);
  const [saved,    setSaved]   = useState(false);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [targetPricingPlan, setTargetPricingPlan] = useState("premium");
  const [writeMode, setWriteMode] = useState("manual"); // 'manual' | 'auto'
  const [briefBio, setBriefBio] = useState("");

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));

  const generate = async () => {
    if (!form.name || !form.title || !form.experience)
      return toast.error("Name, target role, and experience required");
    setLoading(true); setAI(null);
    try {
      const raw = await askGroq(SYSTEM,
        `Name: ${form.name} | Role: ${form.title} | City: ${form.city}\nObjective: ${form.objective}\nEducation: ${form.education}\nExperience: ${form.experience}\nSkills: ${form.skills}`, 1600);
      setAI(parseJSON(raw));
      setStep("template");
      toast.success("CV generated! Now choose a template.");
    } catch (err) { toast.error("AI error: " + err.message); }
    finally { setLoading(false); }
  };

  const generateAutoWrite = async () => {
    if (!form.name || !form.title || !briefBio.trim())
      return toast.error("Name, target role, and brief bio required");
    // Check Creative plan AFTER user has filled details
    const userPlan = user?.plan || "free";
    if (userPlan !== "creative") {
      setTargetPricingPlan("creative");
      setPricingOpen(true);
      toast.error("AI Auto-Writer requires a Creative subscription.");
      return;
    }
    setLoading(true); setAI(null);
    try {
      const userMsg = `Name: ${form.name}
Target Role: ${form.title}
City: ${form.city || "Not Specified"}
Email: ${form.email || "Not Specified"}
Phone: ${form.phone || "Not Specified"}
Brief Bio: ${briefBio}`;

      const raw = await askGroq(AUTO_WRITE_SYSTEM, userMsg, 1600);
      const res = parseJSON(raw);
      
      // Update form state fields with expanded contents so user can edit them
      setForm(prev => ({
        ...prev,
        objective: res.professional_summary || "",
        education: res.education_formatted || "",
        experience: Object.entries(res.experience_bullets || {})
          .map(([job, bullets]) => `${job}:\n${bullets.map(b => `- ${b}`).join("\n")}`)
          .join("\n\n"),
        skills: Object.values(res.skills_categorized || {}).flat().join(", "),
      }));

      setAI(res);
      setStep("template");
      toast.success("AI expanded your details into a complete 1-page CV!");
    } catch (err) {
      toast.error("AI Auto-Writer error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTemplate = (t) => {
    const userPlan = user?.plan || "free";
    // Allow ALL templates to be selected for preview — gate is only at Save/Download
    if (t.plan === "creative" && userPlan !== "creative") {
      toast("👀 Preview mode — upgrade to Creative plan to save/download", { icon: "🔒" });
    } else if (t.plan === "premium" && userPlan === "free") {
      toast("👀 Preview mode — upgrade to Premium plan to save/download", { icon: "🔒" });
    }
    setTpl(t.id);
    setColor(null);
  };

  const saveCV = () => {
    const userPlan = user?.plan || "free";
    // Creative template gate
    if (template === "creative" && userPlan !== "creative") {
      setTargetPricingPlan("creative");
      setPricingOpen(true);
      toast.error("🔒 Only Classic & Minimal are free. Upgrade to Creative plan to save.");
      return;
    }
    // Premium template gate (Modern / Executive)
    if ((template === "modern" || template === "executive") && userPlan === "free") {
      setTargetPricingPlan("premium");
      setPricingOpen(true);
      toast.error("🔒 Only Classic & Minimal are free. Upgrade to Premium plan to save.");
      return;
    }
    const cvData = {
      id: uid(),
      name: form.name,
      email: form.email,
      phone: form.phone,
      city: form.city,
      linkedin: form.linkedin,
      github: form.github,
      title: form.title,
      objective: form.objective,
      education: form.education,
      experience: form.experience,
      skills: form.skills,
      template,
      color,
      ai_content: ai,
      ats_score: ai?.ats_score || null,
      createdAt: new Date().toISOString(),
    };
    storage.saveCV(cvData);
    setSaved(true);
    toast.success(`CV saved! (${template} template, ATS: ${ai?.ats_score||"?"}%)`);
  };

  const downloadPDF = () => {
    const userPlan = user?.plan || "free";
    // Creative template gate
    if (template === "creative" && userPlan !== "creative") {
      setTargetPricingPlan("creative");
      setPricingOpen(true);
      toast.error("🔒 Only Classic & Minimal are free. Upgrade to Creative plan to download.");
      return;
    }
    // Premium template gate (Modern / Executive)
    if ((template === "modern" || template === "executive") && userPlan === "free") {
      setTargetPricingPlan("premium");
      setPricingOpen(true);
      toast.error("🔒 Only Classic & Minimal are free. Upgrade to Premium plan to download.");
      return;
    }
    const el = document.getElementById("cv-preview");
    if (!el) return;
    const w = window.open("", "_blank");
    // -webkit-print-color-adjust ensures dark backgrounds print correctly
    w.document.write(`<html><head><title>${form.name} — CV</title>
      <style>
        body { margin:0; }
        * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
        @media print { @page { margin:0; size:A4; } }
      </style>
      </head><body onload="window.print();window.close();">${el.outerHTML}</body></html>`);
    w.document.close();
  };

  const getComp = (t) => ({
    classic: ClassicCV, modern: ModernCV, minimal: MinimalCV,
    executive: ExecutiveCV, creative: CreativeCV,
  }[t] || ClassicCV);
  const CVComp = getComp(template);
  const activeTemplate = TEMPLATES.find(t=>t.id===template);
  const atsScore = ai?.ats_score || null;

  /* ── Step 1: Form ── */
  if (step === "form") return (
    <div style={{ padding:"32px 24px", maxWidth:860, margin:"0 auto", fontFamily:"system-ui,sans-serif" }}>
      <div style={{ marginBottom:28 }}>
        <h1 style={H1}>✨ AI CV Builder</h1>
        <p style={SUB}>Fill in your details — AI writes a professional, ATS-optimised CV. Then pick a template.</p>
      </div>

      {/* Mode Toggle Tab */}
      <div style={{ display: "flex", background: "#f3f4f6", borderRadius: 8, padding: 4, marginBottom: 20 }}>
        <button
          onClick={() => setWriteMode("manual")}
          style={{
            flex: 1, padding: "10px 0", border: "none", borderRadius: 6, cursor: "pointer",
            fontSize: 13, fontWeight: 600, transition: "all .2s",
            background: writeMode === "manual" ? "#fff" : "transparent",
            color: writeMode === "manual" ? "#7c3aed" : "#6b7280",
            boxShadow: writeMode === "manual" ? "0 1px 4px rgba(0,0,0,0.1)" : "none",
          }}
        >
          📋 Standard Manual Entry (Free)
        </button>
        <button
          onClick={() => {
            // No gate here — let user fill details first; gate is inside generateAutoWrite
            setWriteMode("auto");
          }}
          style={{
            flex: 1, padding: "10px 0", border: "none", borderRadius: 6, cursor: "pointer",
            fontSize: 13, fontWeight: 600, transition: "all .2s",
            background: writeMode === "auto" ? "linear-gradient(135deg, #ec4899, #f43f5e)" : "transparent",
            color: writeMode === "auto" ? "#fff" : "#6b7280",
            boxShadow: writeMode === "auto" ? "0 1px 4px rgba(0,0,0,0.1)" : "none",
          }}
        >
          ✨ AI Auto-Writer (Creative Plan)
        </button>
      </div>

      <div style={CARD}>
        {/* Personal Info */}
        <p style={SEC_TITLE}>Personal Information</p>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
          {[{k:"name",label:"Full Name",ph:"Faraz Ali Khan"},
            {k:"email",label:"Email Address",ph:"faraz@email.com"},
            {k:"phone",label:"Phone Number",ph:"0300-1234567"},
            {k:"city",label:"City",ph:"Karachi"},
            {k:"linkedin",label:"LinkedIn Username",ph:"faraz-ali"},
            {k:"github",label:"GitHub Username (optional)",ph:"faraz-dev"},
          ].map(fi=>(
            <div key={fi.k}>
              <label style={LBL}>{fi.label}</label>
              <input value={form[fi.k]} onChange={f(fi.k)} placeholder={fi.ph} style={INP}/>
            </div>
          ))}
        </div>

        {writeMode === "manual" ? (
          <>
            {/* Professional Info */}
            <p style={{ ...SEC_TITLE, marginTop:22 }}>Professional Details</p>
            <div>
              <label style={LBL}>Target Job Role <span style={{ color:"#ef4444" }}>*</span></label>
              <input value={form.title} onChange={f("title")} placeholder="e.g. Software Engineer, Business Analyst, Marketing Manager" style={INP}/>
            </div>
            {[{k:"objective",label:"Career Objective",ph:"Your professional goal in 1-2 sentences...",rows:2},
              {k:"education",label:"Education",ph:"BS Computer Science, FAST Karachi, 2024, CGPA 3.2",rows:3},
              {k:"experience",label:"Work Experience (describe in plain words) *",
                ph:"Internee at Meezan Bank (Jul–Oct 2024): Developed AI dashboard using React and Python. Improved loan processing speed by 30%...",rows:6},
              {k:"skills",label:"Skills",ph:"React, Node.js, Python, SQL, Excel, Leadership, Communication...",rows:2},
            ].map(fi=>(
              <div key={fi.k} style={{ marginTop:14 }}>
                <label style={LBL}>{fi.label}</label>
                <textarea rows={fi.rows} value={form[fi.k]} onChange={f(fi.k)} placeholder={fi.ph}
                  style={{ ...INP, resize:"vertical", fontFamily:"inherit" }}/>
              </div>
            ))}

            <button onClick={generate} disabled={loading} style={PBTN(loading)}>
              {loading
                ? <span>⏳ AI is crafting your CV<span style={DOT_ANIM}>...</span></span>
                : "✨ Generate CV with AI →"}
            </button>
          </>
        ) : (
          <>
            <p style={{ ...SEC_TITLE, marginTop:22 }}>AI CV Details</p>
            <div>
              <label style={LBL}>Target Job Role <span style={{ color:"#ef4444" }}>*</span></label>
              <input value={form.title} onChange={f("title")} placeholder="e.g. Software Engineer, UI/UX Designer, Marketing Lead" style={INP}/>
            </div>
            <div style={{ marginTop:14 }}>
              <label style={LBL}>Brief raw bio / experience details <span style={{ color:"#ef4444" }}>*</span></label>
              <textarea
                rows={6}
                value={briefBio}
                onChange={e => setBriefBio(e.target.value)}
                placeholder="Write a few lines about your background, education, knowledge & what role you want. (e.g. 'I am Ali. Finished BSCS FAST in 2024. Web dev intern at Meezan Bank. Know React/Node. Software engineer role.')"
                style={{ ...INP, resize:"vertical", fontFamily:"inherit" }}
              />
              <p style={{ fontSize: 11, color: "#6b7280", marginTop: 4 }}>
                💡 AI will auto-expand this brief raw information into a full objective, professional bullets, skills categories, and formatted education.
              </p>
            </div>

            <button onClick={generateAutoWrite} disabled={loading} style={PBTN(loading)}>
              {loading
                ? <span>⏳ AI is auto-writing your 1-Page CV<span style={DOT_ANIM}>...</span></span>
                : "✨ Let AI Auto-Write my CV →"}
            </button>
          </>
        )}

        {loading && <p style={{ textAlign:"center", color:"#7c3aed", fontSize:13, margin:"8px 0 0" }}>
          This takes ~10 seconds — AI is writing bullet points, skills & keywords for you
        </p>}
      </div>

      <PricingModal
        isOpen={pricingOpen}
        onClose={() => setPricingOpen(false)}
        targetPlan={targetPricingPlan}
      />
    </div>
  );

  /* ── Step 2: Template Picker ── */
  if (step === "template") return (
    <div style={{ padding:"32px 24px", maxWidth:980, margin:"0 auto", fontFamily:"system-ui,sans-serif" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:24, flexWrap:"wrap", gap:12 }}>
        <div>
          <h1 style={H1}>Choose a Template</h1>
          <p style={SUB}>Pick the design that best fits your industry</p>
        </div>
        <button onClick={()=>setStep("form")} style={OBTN}>← Edit Info</button>
      </div>

      {/* ATS Score Badge */}
      {atsScore && (
        <div style={{ background: atsScore>=80?"#f0fdf4":atsScore>=60?"#fefce8":"#fef2f2",
          border:`1.5px solid ${atsScore>=80?"#86efac":atsScore>=60?"#fde047":"#fca5a5"}`,
          borderRadius:10, padding:"12px 18px", marginBottom:20, display:"flex", alignItems:"center", gap:12 }}>
          <div style={{ fontSize:28, fontWeight:800, color:atsScore>=80?"#16a34a":atsScore>=60?"#ca8a04":"#dc2626" }}>
            {atsScore}%
          </div>
          <div>
            <p style={{ margin:0, fontWeight:700, fontSize:13, color:"#1f2937" }}>ATS Compatibility Score</p>
            <p style={{ margin:0, fontSize:12, color:"#6b7280" }}>
              {atsScore>=80?"Excellent! Your CV is highly optimised for ATS systems.":atsScore>=60?"Good score — consider adding more industry keywords.":"Add more specific skills and job-relevant keywords to improve."}
            </p>
          </div>
          <div style={{ marginLeft:"auto", display:"flex", flexWrap:"wrap", gap:4, maxWidth:360 }}>
            {ai?.ats_keywords?.slice(0,6).map((k,i)=><span key={i} style={{ background:"rgba(0,0,0,0.06)", fontSize:11, padding:"2px 7px", borderRadius:12 }}>{k}</span>)}
          </div>
        </div>
      )}

      {/* Free plan info banner */}
      {(user?.plan || "free") === "free" && (
        <div style={{ background:"#fefce8", border:"1.5px solid #fcd34d", borderRadius:10,
          padding:"11px 16px", marginBottom:16, display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:18 }}>ℹ️</span>
          <div style={{ fontSize:13, color:"#92400e", lineHeight:1.5 }}>
            <strong>Free Plan:</strong> You can only save/download <strong>Classic</strong> & <strong>Minimal</strong> templates.
            {" "}You can <strong>preview</strong> Modern, Executive & Creative — upgrade to unlock them!
          </div>
        </div>
      )}

      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(180px,1fr))", gap:14, marginBottom:24 }}>
        {TEMPLATES.map(t=>(
          <div key={t.id} onClick={()=>handleSelectTemplate(t)}
            style={{ border:`2px solid ${template===t.id?t.preview.accent:"#e5e7eb"}`,
              borderRadius:12, padding:14, cursor:"pointer", position: "relative",
              background: template===t.id?`${t.preview.accent}10`:"#fff", transition:"all .15s",
              boxShadow: template===t.id?"0 4px 16px rgba(0,0,0,0.1)":"none",
            }}>
            {t.plan !== "free" && (user?.plan || "free") !== t.plan &&
              !((user?.plan === "creative") && t.plan === "premium") && (
              <span style={{
                position: "absolute", top: 8, right: 8, fontSize: 9, fontWeight: 700,
                background: t.plan === "creative" ? "linear-gradient(135deg, #ec4899, #f43f5e)" : "#7c3aed",
                color: "#fff", padding: "2px 6px", borderRadius: 10
              }}>
                👁 Preview Only
              </span>
            )}
            <div style={{ height:72, borderRadius:8,
              background:`linear-gradient(135deg,${t.preview.bg},${t.preview.accent})`,
              display:"flex", alignItems:"center", justifyContent:"center", marginBottom:10,
              position:"relative", overflow:"hidden" }}>
              <div style={{ position:"absolute", left:0, top:0, bottom:0, width:44, background:"rgba(0,0,0,0.2)", display:"flex", flexDirection:"column", justifyContent:"center", padding:"0 8px", gap:3 }}>
                {[...Array(4)].map((_,i)=><div key={i} style={{ height:3, background:"rgba(255,255,255,0.5)", borderRadius:2, width:i===0?"60%":"80%" }}/>)}
              </div>
              <div style={{ position:"absolute", right:8, top:8, bottom:8, flex:1, display:"flex", flexDirection:"column", justifyContent:"flex-start", padding:"0 4px", gap:4 }}>
                {[...Array(3)].map((_,i)=><div key={i} style={{ height:2, background:"rgba(255,255,255,0.4)", borderRadius:1 }}/>)}
              </div>
              <span style={{ color:"#fff", fontSize:18, fontWeight:700, opacity:0.85 }}>Aa</span>
            </div>
            <p style={{ fontSize:13, fontWeight:700, color:"#1e1b4b", margin:"0 0 3px" }}>{t.name}</p>
            <p style={{ fontSize:11, color:"#6b7280", margin:0, lineHeight:1.4 }}>{t.desc}</p>
            {template===t.id && <p style={{ fontSize:11, fontWeight:700, color:t.preview.accent, margin:"6px 0 0" }}>✓ Selected</p>}
          </div>
        ))}
      </div>

      {/* Color Picker for selected template */}
      {activeTemplate && (
        <div style={{ background:"#f9fafb", borderRadius:10, padding:14, marginBottom:20, display:"flex", alignItems:"center", gap:14 }}>
          <p style={{ margin:0, fontSize:13, fontWeight:600, color:"#374151" }}>Color Theme:</p>
          <div style={{ display:"flex", gap:8 }}>
            {activeTemplate.colors.map((c,i)=>(
              <button key={i} onClick={()=>setColor(c)} style={{
                width:24, height:24, borderRadius:"50%", background:c, border:`3px solid ${color===c?"#fff":"transparent"}`,
                outline: color===c?`2px solid ${c}`:"none", cursor:"pointer", transition:"all .15s",
              }}/>
            ))}
            <button onClick={()=>setColor(null)} style={{ fontSize:11, padding:"2px 8px", borderRadius:20,
              border:"1.5px solid #e5e7eb", background: color===null?"#1e1b4b":"#fff",
              color: color===null?"#fff":"#374151", cursor:"pointer", fontWeight:600 }}>Default</button>
          </div>
        </div>
      )}

      <button onClick={()=>setStep("preview")} style={PBTN(false)}>Preview My CV →</button>
    </div>
  );

  /* ── Step 3: Preview + Download ── */
  if (step === "preview") return (
    <div style={{ padding:"32px 24px", maxWidth:900, margin:"0 auto", fontFamily:"system-ui,sans-serif" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18, flexWrap:"wrap", gap:10 }}>
        <div style={{ display:"flex", gap:8 }}>
          <button onClick={()=>setStep("template")} style={OBTN}>← Templates</button>
          <button onClick={()=>setStep("form")}     style={OBTN}>Edit Info</button>
        </div>
        <div style={{ display:"flex", gap:8 }}>
          {atsScore&&<div style={{ display:"flex", alignItems:"center", gap:6, background: atsScore>=80?"#f0fdf4":"#fefce8",
            border:`1px solid ${atsScore>=80?"#86efac":"#fde047"}`, borderRadius:8, padding:"6px 12px" }}>
            <span style={{ fontWeight:800, color:atsScore>=80?"#16a34a":"#ca8a04" }}>{atsScore}%</span>
            <span style={{ fontSize:11, color:"#6b7280" }}>ATS Score</span>
          </div>}
          <button onClick={saveCV} style={{ background:saved?"#059669":"#0891b2", color:"#fff",
            border:"none", borderRadius:8, padding:"9px 16px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
            {saved?"✅ Saved!":"💾 Save CV"}
          </button>
          <button onClick={downloadPDF} style={{ background:"#7c3aed", color:"#fff",
            border:"none", borderRadius:8, padding:"9px 16px", fontSize:13, fontWeight:600, cursor:"pointer" }}>
            ⬇ Download PDF
          </button>
        </div>
      </div>

      {/* Template selector row on preview */}
      <div style={{ display:"flex", gap:8, marginBottom:14, overflowX:"auto", paddingBottom:4 }}>
        {TEMPLATES.map(t=>(
          <button key={t.id} onClick={()=>handleSelectTemplate(t)}
            style={{ flexShrink:0, padding:"6px 14px", borderRadius:20, fontSize:12, fontWeight:600, cursor:"pointer",
              background:template===t.id?t.preview.accent:"#f3f4f6",
              color:template===t.id?"#fff":"#374151", border:"none", transition:"all .15s" }}>
            {t.name}
          </button>
        ))}
      </div>

      <div style={{ border:"1.5px solid #e5e7eb", borderRadius:12, overflow:"hidden", boxShadow:"0 4px 24px rgba(0,0,0,0.08)" }}>
        <CVComp form={form} ai={ai} color={color}/>
      </div>
      <p style={{ fontSize:12, color:"#9ca3af", textAlign:"center", marginTop:10 }}>
        💡 Download PDF → open in Chrome → Ctrl+P → "Save as PDF" → margins: None
      </p>

      <PricingModal
        isOpen={pricingOpen}
        onClose={() => setPricingOpen(false)}
        targetPlan={targetPricingPlan}
      />
    </div>
  );
}

const H1       = { fontSize:24, fontWeight:700, color:"#1e1b4b", margin:"0 0 6px" };
const SUB      = { color:"#6b7280", marginBottom:0, fontSize:14 };
const CARD     = { background:"#fff", borderRadius:12, padding:24, border:"1.5px solid #ede9fe" };
const SEC_TITLE= { fontSize:13, fontWeight:700, color:"#1e1b4b", margin:"0 0 12px", textTransform:"uppercase", letterSpacing:0.5 };
const LBL      = { display:"block", fontSize:12, fontWeight:600, color:"#374151", marginBottom:5 };
const INP      = { width:"100%", border:"1.5px solid #e5e7eb", borderRadius:8, padding:"10px 12px",
  fontSize:14, outline:"none", boxSizing:"border-box", color:"#1f2937" };
const PBTN     = d => ({ marginTop:22, background:d?"#a78bfa":"#7c3aed", color:"#fff", border:"none",
  borderRadius:10, padding:"13px 28px", fontSize:15, fontWeight:600, cursor:d?"not-allowed":"pointer", width:"100%" });
const OBTN     = { background:"none", border:"1.5px solid #e5e7eb", borderRadius:8, padding:"9px 16px",
  cursor:"pointer", fontSize:13, color:"#374151", fontWeight:500 };
const DOT_ANIM = { display:"inline-block" };