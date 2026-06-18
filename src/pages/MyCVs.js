import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { storage } from "../utils/storage";

/* ── Template color map ─────────────────────────────── */
const TPL_META = {
  classic:   { label: "Classic",   accent: "#1e3a5f", icon: "🏛" },
  modern:    { label: "Modern",    accent: "#4c1d95", icon: "💼" },
  minimal:   { label: "Minimal",   accent: "#059669", icon: "✦"  },
  executive: { label: "Executive", accent: "#ca8a04", icon: "👔" },
  creative:  { label: "Creative",  accent: "#e11d48", icon: "🎨" },
};

/* ── Mini CV card preview ───────────────────────────── */
function CVCard({ cv, onDelete, onView }) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const meta = TPL_META[cv.template] || TPL_META.classic;
  const color = cv.color || meta.accent;
  const score = cv.ats_score || cv.ai_content?.ats_score;
  const date  = cv.createdAt ? new Date(cv.createdAt).toLocaleDateString("en-PK", {
    day:"numeric", month:"short", year:"numeric"
  }) : "—";

  return (
    <div style={{
      background: "#fff", borderRadius: 14, border: "1.5px solid #ede9fe",
      overflow: "hidden", boxShadow: "0 2px 8px rgba(124,58,237,0.06)",
      transition: "box-shadow .2s",
      display: "flex", flexDirection: "column",
    }}>
      {/* Colour strip */}
      <div style={{ height: 6, background: color }} />

      {/* Mini CV mockup */}
      <div onClick={() => onView(cv)} style={{
        height: 140, background: "#f8fafc", cursor: "pointer",
        display: "flex", alignItems: "stretch", overflow: "hidden",
        borderBottom: "1px solid #f1f5f9", position: "relative",
      }}>
        {/* sidebar for modern/executive */}
        {(cv.template === "modern") && (
          <div style={{ width: 44, background: color, opacity: 0.9, flexShrink: 0, padding: "10px 6px", display:"flex", flexDirection:"column", gap:4 }}>
            {[...Array(5)].map((_,i)=><div key={i} style={{ height:2, background:"rgba(255,255,255,0.5)", borderRadius:1, width: i===0?"50%":"80%" }}/>)}
          </div>
        )}
        {cv.template === "executive" && (
          <div style={{ position:"absolute", top:0, left:0, right:0, height:36, background:"#1c1917", display:"flex", alignItems:"center", padding:"0 10px" }}>
            <div style={{ fontSize:9, fontWeight:700, color:"#fff", letterSpacing:1, textTransform:"uppercase", opacity:0.85 }}>{cv.name}</div>
          </div>
        )}
        {cv.template === "creative" && (
          <div style={{ position:"absolute", top:0, left:0, right:0, height:5, background: color }} />
        )}
        <div style={{ flex:1, padding: cv.template==="executive"?"42px 12px 10px":"10px 12px", display:"flex", flexDirection:"column", gap:5 }}>
          {cv.template !== "executive" && (
            <div>
              <div style={{ height:8, background:"#1e1b4b", borderRadius:2, width:"55%", marginBottom:3 }}/>
              <div style={{ height:5, background:color, borderRadius:2, width:"35%", opacity:0.8 }}/>
            </div>
          )}
          <div style={{ display:"flex", flexDirection:"column", gap:3, marginTop:4 }}>
            {[...Array(6)].map((_,i)=><div key={i} style={{ height:3, background:"#e5e7eb", borderRadius:2, width: i%3===0?"90%":i%3===1?"75%":"60%" }}/>)}
          </div>
          <div style={{ marginTop:6, display:"flex", gap:4, flexWrap:"wrap" }}>
            {[...Array(3)].map((_,i)=><div key={i} style={{ height:10, background:`${color}22`, borderRadius:10, width:28+i*8 }}/>)}
          </div>
        </div>
        {/* Hover overlay */}
        <div style={{
          position:"absolute", inset:0, background:"rgba(124,58,237,0.07)",
          display:"flex", alignItems:"center", justifyContent:"center",
          opacity:0, transition:"opacity .2s",
        }}
          onMouseEnter={e=>e.currentTarget.style.opacity=1}
          onMouseLeave={e=>e.currentTarget.style.opacity=0}>
          <span style={{ fontSize:12, fontWeight:700, color:"#7c3aed", background:"#fff",
            padding:"5px 14px", borderRadius:20, boxShadow:"0 2px 8px rgba(0,0,0,0.12)" }}>
            Click to Preview
          </span>
        </div>
      </div>

      {/* Info */}
      <div style={{ padding: "14px 16px", flex:1 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <p style={{ margin:"0 0 2px", fontSize:15, fontWeight:700, color:"#1e1b4b",
              whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
              {cv.name || "Unnamed CV"}
            </p>
            <p style={{ margin:0, fontSize:12, color:"#7c3aed", fontWeight:600 }}>{cv.title || "—"}</p>
          </div>
          {score && (
            <div style={{ flexShrink:0, textAlign:"center", background: score>=80?"#f0fdf4":score>=60?"#fefce8":"#fef2f2",
              border:`1px solid ${score>=80?"#86efac":score>=60?"#fde047":"#fca5a5"}`,
              borderRadius:8, padding:"4px 8px" }}>
              <div style={{ fontSize:14, fontWeight:800, color:score>=80?"#16a34a":score>=60?"#ca8a04":"#dc2626" }}>{score}%</div>
              <div style={{ fontSize:9, color:"#6b7280", fontWeight:500 }}>ATS</div>
            </div>
          )}
        </div>

        <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:10 }}>
          <span style={{ fontSize:11, fontWeight:600, color:"#fff", background:color,
            padding:"2px 8px", borderRadius:20 }}>{meta.icon} {meta.label}</span>
          <span style={{ fontSize:11, color:"#9ca3af" }}>{date}</span>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display:"flex", borderTop:"1px solid #f1f5f9" }}>
        <button onClick={() => onView(cv)} style={BTN("#7c3aed")}>👁 Preview</button>
        <button onClick={() => downloadCV(cv)} style={BTN("#0891b2")}>⬇ PDF</button>
        {confirmDelete
          ? <button onClick={() => { onDelete(cv.id); setConfirmDelete(false); }} style={BTN("#dc2626")}>Confirm?</button>
          : <button onClick={() => setConfirmDelete(true)} style={BTN("#9ca3af")}>🗑</button>
        }
      </div>
    </div>
  );
}

/* ── Download helper ───────────────────────────────── */
function downloadCV(cv) {
  const html = buildCVHTML(cv);
  if (!html) { toast.error("CV data incomplete"); return; }
  const w = window.open("", "_blank");
  w.document.write(`<html><head><title>${cv.name} — CV</title>
    <style>
      body{margin:0;font-family:${cv.template==="classic"||cv.template==="executive"?"'Times New Roman',Georgia,serif":"Arial,sans-serif"}}
      *{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important;color-adjust:exact!important}
      @media print{@page{margin:0;size:A4}}
    </style></head>
    <body onload="window.print();window.close();">${html}</body></html>`);
  w.document.close();
}

/* ── Rebuild CV HTML from saved data ──────────────── */
function buildCVHTML(cv) {
  const ai   = cv.ai_content || {};
  const c    = cv.color || (TPL_META[cv.template]?.accent) || "#1e3a5f";
  const form = cv;

  const expSection = () => {
    if (ai.experience_bullets) {
      return Object.entries(ai.experience_bullets).map(([job,bullets])=>`
        <div style="margin-bottom:12px">
          <strong style="font-size:13px">${job}</strong>
          <ul style="margin:4px 0 0 18px;padding:0">
            ${bullets.map(b=>`<li style="margin-bottom:2px">${b}</li>`).join("")}
          </ul>
        </div>`).join("");
    }
    return `<p style="margin:0">${form.experience||""}</p>`;
  };

  const skillsSection = () => {
    if (!ai.skills_categorized) return "";
    return Object.entries(ai.skills_categorized)
      .filter(([,s])=>s.length>0)
      .map(([cat,s])=>`<p style="margin:3px 0"><strong>${cat}:</strong> ${s.join(", ")}</p>`)
      .join("");
  };

  if (cv.template === "modern") {
    return `<div style="display:flex;min-height:900px;font-family:Arial,sans-serif;font-size:13.5px">
      <div style="width:215px;background:${c};color:#fff;padding:32px 18px;flex-shrink:0">
        <div style="width:70px;height:70px;border-radius:50%;background:rgba(255,255,255,0.15);display:flex;align-items:center;justify-content:center;font-size:28px;font-weight:700;margin-bottom:14px">${form.name?.[0]||"?"}</div>
        <h1 style="font-size:17px;font-weight:700;margin:0 0 3px;line-height:1.3">${form.name}</h1>
        <p style="font-size:11.5px;color:rgba(255,255,255,0.65);margin:0 0 22px">${form.title}</p>
        <p style="font-size:9.5px;font-weight:700;color:rgba(255,255,255,0.6);text-transform:uppercase;letter-spacing:1.5px;margin:0 0 6px;border-bottom:1px solid rgba(255,255,255,0.15);padding-bottom:4px">Contact</p>
        ${form.email?`<p style="margin:3px 0;font-size:11.5px">✉ ${form.email}</p>`:""}
        ${form.phone?`<p style="margin:3px 0;font-size:11.5px">📞 ${form.phone}</p>`:""}
        ${form.city ?`<p style="margin:3px 0;font-size:11.5px">📍 ${form.city}</p>`:""}
        ${form.linkedin?`<p style="margin:3px 0;font-size:11.5px">🔗 ${form.linkedin}</p>`:""}
        ${ai.skills_categorized?`
        <p style="font-size:9.5px;font-weight:700;color:rgba(255,255,255,0.6);text-transform:uppercase;letter-spacing:1.5px;margin:16px 0 6px;border-bottom:1px solid rgba(255,255,255,0.15);padding-bottom:4px">Skills</p>
        ${Object.entries(ai.skills_categorized).filter(([,s])=>s.length).map(([cat,s])=>`
          <p style="font-size:9.5px;font-weight:700;color:rgba(255,255,255,0.5);text-transform:uppercase;margin:0 0 3px">${cat}</p>
          ${s.map(sk=>`<p style="font-size:11.5px;margin:1px 0;color:rgba(255,255,255,0.85)">• ${sk}</p>`).join("")}
        `).join("")}`:""}
      </div>
      <div style="flex:1;padding:32px 26px;line-height:1.75">
        ${ai.professional_summary?`<h3 style="font-size:11px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1.2px;margin:0 0 8px;border-bottom:1.5px solid ${c}22;padding-bottom:3px">About Me</h3><p style="margin:0 0 18px;color:#374151;text-align:justify">${ai.professional_summary}</p>`:""}
        ${form.experience||ai.experience_bullets?`<h3 style="font-size:11px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1.2px;margin:0 0 8px;border-bottom:1.5px solid ${c}22;padding-bottom:3px">Experience</h3><div style="margin-bottom:18px">${expSection()}</div>`:""}
        ${form.education?`<h3 style="font-size:11px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1.2px;margin:0 0 8px;border-bottom:1.5px solid ${c}22;padding-bottom:3px">Education</h3><p style="color:#374151;margin:0">${form.education}</p>`:""}
      </div>
    </div>`;
  }

  if (cv.template === "executive") {
    return `<div style="font-family:'Times New Roman',Georgia,serif;color:#1c1917;min-height:900px;font-size:13.5px">
      <div style="background:#1c1917;color:#fff;padding:36px 52px;margin-bottom:28px">
        <h1 style="font-size:30px;font-weight:300;margin:0 0 4px;letter-spacing:3px;text-transform:uppercase">${form.name}</h1>
        <p style="font-size:13px;color:${c};margin:0 0 10px;letter-spacing:1.5px;text-transform:uppercase;font-weight:600">${form.title}</p>
        <p style="font-size:11.5px;color:rgba(255,255,255,0.6);margin:0">${[form.email,form.phone,form.city,form.linkedin&&`LinkedIn: ${form.linkedin}`].filter(Boolean).join("   ·   ")}</p>
      </div>
      <div style="padding:0 52px 40px">
        ${ai.professional_summary?`<div style="display:flex;align-items:center;gap:8px;margin-bottom:7px"><div style="width:24px;height:2px;background:${c}"></div><h3 style="font-size:10px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:2.5px;margin:0">Executive Profile</h3><div style="flex:1;height:1px;background:#e7e5e4"></div></div><p style="margin:0 0 18px;text-align:justify;font-style:italic;color:#44403c">${ai.professional_summary}</p>`:""}
        ${form.experience||ai.experience_bullets?`<div style="display:flex;align-items:center;gap:8px;margin-bottom:7px"><div style="width:24px;height:2px;background:${c}"></div><h3 style="font-size:10px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:2.5px;margin:0">Career History</h3><div style="flex:1;height:1px;background:#e7e5e4"></div></div><div style="margin-bottom:18px;color:#57534e">${expSection()}</div>`:""}
        ${form.education?`<div style="display:flex;align-items:center;gap:8px;margin-bottom:7px"><div style="width:24px;height:2px;background:${c}"></div><h3 style="font-size:10px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:2.5px;margin:0">Education</h3><div style="flex:1;height:1px;background:#e7e5e4"></div></div><p style="margin:0 0 18px;color:#57534e">${form.education}</p>`:""}
        ${ai.skills_categorized?`<div style="display:flex;align-items:center;gap:8px;margin-bottom:7px"><div style="width:24px;height:2px;background:${c}"></div><h3 style="font-size:10px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:2.5px;margin:0">Core Competencies</h3><div style="flex:1;height:1px;background:#e7e5e4"></div></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${Object.entries(ai.skills_categorized).filter(([,s])=>s.length).map(([cat,s])=>`<div><p style="font-size:10px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1px;margin:0 0 3px">${cat}</p><p style="margin:0;font-size:12.5px;color:#57534e">${s.join(" · ")}</p></div>`).join("")}</div>`:""}
      </div>
    </div>`;
  }

  if (cv.template === "minimal") {
    return `<div style="font-family:Arial,sans-serif;padding:44px 52px;background:#fff;color:#111;min-height:900px;font-size:13.5px;line-height:1.75">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #111;padding-bottom:12px;margin-bottom:22px">
        <div><h1 style="font-size:26px;font-weight:700;margin:0 0 2px">${form.name}</h1><p style="margin:0;color:${c};font-weight:600;font-size:13px">${form.title}</p></div>
        <div style="text-align:right;font-size:11.5px;color:#555;line-height:1.9">${[form.email,form.phone,form.city].filter(Boolean).map(x=>`<div>${x}</div>`).join("")}</div>
      </div>
      ${ai.professional_summary?`<div style="border-left:3px solid ${c};padding-left:9px;margin-bottom:18px"><h3 style="font-size:11.5px;font-weight:700;color:#111;margin:0 0 6px">Summary</h3><p style="margin:0;color:#374151;text-align:justify">${ai.professional_summary}</p></div>`:""}
      ${form.experience||ai.experience_bullets?`<div style="border-left:3px solid ${c};padding-left:9px;margin-bottom:18px"><h3 style="font-size:11.5px;font-weight:700;color:#111;margin:0 0 6px">Experience</h3>${expSection()}</div>`:""}
      ${form.education?`<div style="border-left:3px solid ${c};padding-left:9px;margin-bottom:18px"><h3 style="font-size:11.5px;font-weight:700;color:#111;margin:0 0 6px">Education</h3><p style="margin:0;color:#374151">${form.education}</p></div>`:""}
      ${ai.skills_categorized?`<div style="border-left:3px solid ${c};padding-left:9px;margin-bottom:18px"><h3 style="font-size:11.5px;font-weight:700;color:#111;margin:0 0 6px">Skills</h3>${skillsSection()}</div>`:""}
    </div>`;
  }

  if (cv.template === "creative") {
    const skillsHtml = () => {
      if (!ai.skills_categorized) return "";
      return Object.entries(ai.skills_categorized).map(([cat,skills])=>skills.length>0?`
        <div style="margin-bottom:10px">
          <p style="font-size:10px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:0.8px;margin:0 0 4px">${cat}</p>
          <div style="display:flex;flex-wrap:wrap;gap:4px">
            ${skills.map(s=>`<span style="background:${c}12;color:${c};font-size:11px;padding:2px 7px;border-radius:12px;font-weight:600">${s}</span>`).join("")}
          </div>
        </div>`: "").join("");
    };

    return `<div style="font-family:Arial,sans-serif;background:#fff;min-height:900px;font-size:13.5px;line-height:1.6">
      <div style="background:${c};height:8px"></div>
      <div style="padding:28px 48px 0">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:24px">
          <div>
            <h1 style="font-size:30px;font-weight:900;color:#0f172a;margin:0 0 2px;letter-spacing:-0.5px">${form.name}</h1>
            <p style="margin:0;font-size:15px;font-weight:600;color:${c}">${form.title}</p>
          </div>
          <div style="text-align:right;font-size:12px;color:#475569;line-height:2">
            ${form.email?`<div>✉ ${form.email}</div>`:""}
            ${form.phone?`<div>📞 ${form.phone}</div>`:""}
            ${form.city ?`<div>📍 ${form.city}</div>`:""}
            ${form.linkedin?`<div style="color:${c};font-weight:600">LinkedIn: ${form.linkedin}</div>`:""}
          </div>
        </div>
        <div style="display:flex;gap:28px">
          <div style="flex:1">
            ${ai.professional_summary?`
              <div style="margin-bottom:18px">
                <h3 style="font-size:11px;font-weight:800;color:#0f172a;margin:0 0 8px;display:flex;align-items:center;gap:6px">
                  <span style="width:22px;height:22px;background:${c};border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#fff">★</span>
                  About
                </h3>
                <p style="margin:0;color:#374151;line-height:1.75;text-align:justify">${ai.professional_summary}</p>
              </div>`:""}
            ${form.experience||ai.experience_bullets?`
              <div style="margin-bottom:18px">
                <h3 style="font-size:11px;font-weight:800;color:#0f172a;margin:0 0 8px;display:flex;align-items:center;gap:6px">
                  <span style="width:22px;height:22px;background:${c};border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#fff">◆</span>
                  Experience
                </h3>
                ${ai.experience_bullets?
                  Object.entries(ai.experience_bullets).map(([job,bullets])=>`
                    <div style="margin-bottom:14px;border-left:3px solid ${c};padding-left:12px">
                      <strong style="color:#0f172a;font-size:13px">${job}</strong>
                      <ul style="margin:4px 0 0 0;padding:0;list-style:none">
                        ${bullets.map(b=>`<li style="margin-bottom:2px;color:#374151;padding-left:12px;position:relative">
                          <span style="position:absolute;left:0;color:${c}">›</span>${b}
                        </li>`).join("")}
                      </ul>
                    </div>`).join(""): `<p style="margin:0;color:#374151">${form.experience}</p>`}
              </div>`:""}
          </div>
          <div style="width:240px;flex-shrink:0">
            ${form.education?`
              <div style="margin-bottom:18px">
                <h3 style="font-size:11px;font-weight:800;color:#0f172a;margin:0 0 8px;display:flex;align-items:center;gap:6px">
                  <span style="width:22px;height:22px;background:${c};border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#fff">🎓</span>
                  Education
                </h3>
                <p style="margin:0;color:#374151;font-size:12.5px">${form.education}</p>
              </div>`:""}
            ${ai.skills_categorized?`
              <div style="margin-bottom:18px">
                <h3 style="font-size:11px;font-weight:800;color:#0f172a;margin:0 0 8px;display:flex;align-items:center;gap:6px">
                  <span style="width:22px;height:22px;background:${c};border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#fff">⚡</span>
                  Skills
                </h3>
                ${skillsHtml()}
              </div>`:""}
            ${ai.ats_keywords?`
              <div style="margin-bottom:18px">
                <h3 style="font-size:11px;font-weight:800;color:#0f172a;margin:0 0 8px;display:flex;align-items:center;gap:6px">
                  <span style="width:22px;height:22px;background:${c};border-radius:4px;display:inline-flex;align-items:center;justify-content:center;font-size:12px;color:#fff">🔍</span>
                  Keywords
                </h3>
                <div style="display:flex;flex-wrap:wrap;gap:3px">
                  ${ai.ats_keywords.map(k=>`<span style="background:#f1f5f9;color:#475569;font-size:10.5px;padding:2px 6px;border-radius:4px">${k}</span>`).join("")}
                </div>
              </div>`:""}
          </div>
        </div>
      </div>
    </div>`;
  }

  // Classic (default) + Creative fallback
  return `<div style="font-family:'Times New Roman',Georgia,serif;padding:44px 52px;background:#fff;color:#111;min-height:900px;font-size:13.5px;line-height:1.75">
    <div style="border-bottom:3px solid ${c};padding-bottom:14px;margin-bottom:22px">
      <h1 style="font-size:28px;font-weight:700;color:${c};margin:0 0 3px;letter-spacing:0.3px">${form.name}</h1>
      <p style="font-size:13px;font-weight:600;color:#444;margin:0 0 6px">${form.title}</p>
      <p style="font-size:11.5px;color:#666;margin:0">${[form.email,form.phone,form.city,form.linkedin&&`LinkedIn: ${form.linkedin}`].filter(Boolean).join("  |  ")}</p>
    </div>
    ${ai.professional_summary?`<div style="margin-bottom:16px"><h3 style="font-size:10.5px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1.8px;margin:0 0 5px;border-bottom:1.5px solid ${c};padding-bottom:3px">Professional Summary</h3><p style="margin:0;text-align:justify">${ai.professional_summary}</p></div>`:""}
    ${form.experience||ai.experience_bullets?`<div style="margin-bottom:16px"><h3 style="font-size:10.5px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1.8px;margin:0 0 5px;border-bottom:1.5px solid ${c};padding-bottom:3px">Work Experience</h3>${expSection()}</div>`:""}
    ${form.education?`<div style="margin-bottom:16px"><h3 style="font-size:10.5px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1.8px;margin:0 0 5px;border-bottom:1.5px solid ${c};padding-bottom:3px">Education</h3><p style="margin:0">${form.education}</p></div>`:""}
    ${ai.skills_categorized?`<div style="margin-bottom:16px"><h3 style="font-size:10.5px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1.8px;margin:0 0 5px;border-bottom:1.5px solid ${c};padding-bottom:3px">Skills</h3>${skillsSection()}</div>`:""}
    ${ai.ats_keywords?`<div style="margin-bottom:16px"><h3 style="font-size:10.5px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:1.8px;margin:0 0 5px;border-bottom:1.5px solid ${c};padding-bottom:3px">Keywords</h3><p style="margin:0;color:#555">${ai.ats_keywords.join(" · ")}</p></div>`:""}
  </div>`;
}

/* ── Shared button style ───────────────────────────── */
const BTN = (color) => ({
  flex:1, padding:"10px 4px", background:"none", border:"none",
  borderRight:"1px solid #f1f5f9", color, fontWeight:600, fontSize:12,
  cursor:"pointer", transition:"background .15s",
});

/* ── Main Page ─────────────────────────────────────── */
export default function MyCVs() {
  const navigate = useNavigate();
  const [cvs, setCVs] = useState(() => storage.getCVs());
  const [preview, setPreview] = useState(null); // cv being previewed

  const handleDelete = (id) => {
    storage.deleteCV(id);
    setCVs(storage.getCVs());
    toast.success("CV deleted");
    if (preview?.id === id) setPreview(null);
  };

  return (
    <div style={{ padding:"32px 28px", maxWidth:1100, margin:"0 auto", fontFamily:"system-ui,sans-serif" }}>

      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:28, flexWrap:"wrap", gap:12 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700, color:"#1e1b4b", margin:"0 0 4px" }}>📂 My CVs</h1>
          <p style={{ color:"#6b7280", margin:0, fontSize:14 }}>
            {cvs.length === 0 ? "No CVs saved yet" : `${cvs.length} CV${cvs.length>1?"s":""} saved`}
          </p>
        </div>
        <button onClick={() => navigate("/cv")} style={{
          background:"#7c3aed", color:"#fff", border:"none", borderRadius:9,
          padding:"11px 20px", fontSize:14, fontWeight:600, cursor:"pointer",
        }}>
          ✨ Build New CV
        </button>
      </div>

      {/* Empty state */}
      {cvs.length === 0 && (
        <div style={{ textAlign:"center", padding:"80px 20px", background:"#fff",
          borderRadius:16, border:"1.5px dashed #ede9fe" }}>
          <div style={{ fontSize:52, marginBottom:16 }}>📄</div>
          <h2 style={{ fontSize:18, color:"#1e1b4b", margin:"0 0 8px" }}>No CVs yet</h2>
          <p style={{ color:"#6b7280", margin:"0 0 20px" }}>Build your first AI-powered CV — it takes under 2 minutes!</p>
          <button onClick={() => navigate("/cv")} style={{
            background:"#7c3aed", color:"#fff", border:"none", borderRadius:9,
            padding:"11px 24px", fontSize:14, fontWeight:600, cursor:"pointer",
          }}>✨ Create My First CV</button>
        </div>
      )}

      {/* CV Grid */}
      {cvs.length > 0 && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(240px,1fr))", gap:18 }}>
          {cvs.map(cv => (
            <CVCard key={cv.id} cv={cv} onDelete={handleDelete} onView={setPreview} />
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {preview && (
        <div style={{
          position:"fixed", inset:0, background:"rgba(0,0,0,0.6)", zIndex:1000,
          display:"flex", alignItems:"flex-start", justifyContent:"center",
          padding:"20px 16px", overflowY:"auto",
        }} onClick={() => setPreview(null)}>
          <div style={{ background:"#fff", borderRadius:16, maxWidth:860, width:"100%",
            boxShadow:"0 24px 60px rgba(0,0,0,0.25)", overflow:"hidden",
          }} onClick={e => e.stopPropagation()}>

            {/* Modal header */}
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
              padding:"14px 20px", borderBottom:"1px solid #e5e7eb", background:"#f9fafb" }}>
              <div>
                <span style={{ fontWeight:700, color:"#1e1b4b", fontSize:15 }}>{preview.name}</span>
                <span style={{ marginLeft:10, fontSize:12, color:"#7c3aed", fontWeight:600 }}>
                  {TPL_META[preview.template]?.icon} {TPL_META[preview.template]?.label}
                </span>
                {(preview.ats_score||preview.ai_content?.ats_score) && (
                  <span style={{ marginLeft:10, fontSize:12, fontWeight:700,
                    color: (preview.ats_score||preview.ai_content?.ats_score)>=80?"#16a34a":"#ca8a04" }}>
                    ATS: {preview.ats_score||preview.ai_content?.ats_score}%
                  </span>
                )}
              </div>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => downloadCV(preview)} style={{
                  background:"#7c3aed", color:"#fff", border:"none", borderRadius:7,
                  padding:"7px 14px", fontSize:13, fontWeight:600, cursor:"pointer",
                }}>⬇ Download PDF</button>
                <button onClick={() => setPreview(null)} style={{
                  background:"#f3f4f6", color:"#374151", border:"none", borderRadius:7,
                  padding:"7px 12px", fontSize:13, fontWeight:600, cursor:"pointer",
                }}>✕ Close</button>
              </div>
            </div>

            {/* CV rendered */}
            <div style={{ maxHeight:"75vh", overflowY:"auto" }}
              dangerouslySetInnerHTML={{ __html: buildCVHTML(preview) }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
