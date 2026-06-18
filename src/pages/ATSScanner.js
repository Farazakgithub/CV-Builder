import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import { askGroq, parseJSON } from "../utils/groq";
import { storage, uid }       from "../utils/storage";
import { useAuth }             from "../context/AuthContext";
import PricingModal            from "../components/PricingModal";

const SYSTEM = `You are an expert ATS analyzer for the Pakistani job market.
Analyze the CV against the job description thoroughly.
Reply ONLY in valid JSON — no markdown, no extra text.
Format:
{
  "ats_score": <0-100>,
  "missing_keywords": ["keyword"],
  "matched_keywords":  ["keyword"],
  "suggestions":       ["specific, actionable fix"],
  "strengths":         ["what is good"],
  "critical_issues":   ["serious problems that will cause rejection"],
  "formatting_tips":   ["formatting improvements"],
  "summary": "2-3 sentence plain English assessment"
}`;

/* ── Extract text from uploaded file ─────────────────────────── */
async function extractTextFromFile(file) {
  const name = file.name.toLowerCase();

  // Plain text / markdown
  if (name.endsWith(".txt") || name.endsWith(".md")) {
    return await file.text();
  }

  // PDF — use PDF.js from CDN
  if (name.endsWith(".pdf")) {
    return await extractPDF(file);
  }

  // DOCX — read as binary, strip XML tags
  if (name.endsWith(".docx")) {
    return await extractDOCX(file);
  }

  throw new Error("Unsupported format. Use PDF, DOCX, or TXT.");
}

async function extractPDF(file) {
  // Load PDF.js from CDN dynamically
  if (!window.pdfjsLib) {
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page    = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map(item => item.str).join(" ") + "\n";
  }
  return text.trim();
}

async function extractDOCX(file) {
  // DOCX is a zip — read as ArrayBuffer, find document.xml, strip tags
  const arrayBuffer = await file.arrayBuffer();
  const uint8 = new Uint8Array(arrayBuffer);

  // Try using JSZip from CDN
  if (!window.JSZip) {
    await loadScript("https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js");
  }
  try {
    const zip  = await window.JSZip.loadAsync(arrayBuffer);
    const xml  = await zip.file("word/document.xml").async("string");
    // Strip XML tags, clean whitespace
    const text = xml
      .replace(/<w:p[ >]/g, "\n<w:p>")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return text;
  } catch {
    throw new Error("Could not read DOCX. Try copying text manually.");
  }
}

function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = document.createElement("script");
    s.src = src; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
}

/* ── Score Ring ───────────────────────────────────────────────── */
function ScoreRing({ score }) {
  const color = score >= 70 ? "#16a34a" : score >= 50 ? "#d97706" : "#dc2626";
  const label = score >= 70 ? "Good Match" : score >= 50 ? "Needs Work" : "Low Match";
  const r     = 44, circ = 2 * Math.PI * r;
  const dash  = (score / 100) * circ;
  return (
    <div style={{ textAlign:"center", flexShrink:0 }}>
      <svg width={110} height={110} viewBox="0 0 110 110">
        <circle cx={55} cy={55} r={r} fill="none" stroke="#e5e7eb" strokeWidth={10}/>
        <circle cx={55} cy={55} r={r} fill="none" stroke={color} strokeWidth={10}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          transform="rotate(-90 55 55)" style={{ transition:"stroke-dasharray 1.2s ease" }}/>
        <text x={55} y={58} textAnchor="middle" fontSize={22} fontWeight={800} fill={color}>{score}</text>
      </svg>
      <div style={{ fontSize:13, fontWeight:600, color, marginTop:2 }}>{label}</div>
      <div style={{ fontSize:11, color:"#9ca3af" }}>out of 100</div>
    </div>
  );
}

/* ── Main Component ───────────────────────────────────────────── */
export default function ATSScanner() {
  const { user }                    = useAuth();
  const [inputMode,  setInputMode]  = useState("paste");   // paste | upload
  const [cvText,     setCvText]     = useState("");
  const [jdText,     setJdText]     = useState("");
  const [fileName,   setFileName]   = useState("");
  const [extracting, setExtracting] = useState(false);
  const [loading,    setLoading]    = useState(false);
  const [result,     setResult]     = useState(null);
  const [pricingOpen, setPricingOpen] = useState(false);
  const fileRef                     = useRef();

  /* File upload handler */
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setFileName(file.name);
    setExtracting(true);
    setCvText("");
    try {
      const text = await extractTextFromFile(file);
      if (!text || text.length < 50)
        throw new Error("Could not extract text. Try a different file or paste manually.");
      setCvText(text);
      toast.success(`✅ Extracted ${text.length} characters from ${file.name}`);
    } catch (err) {
      toast.error(err.message);
      setFileName("");
    } finally {
      setExtracting(false);
    }
  };

  /* Scan */
  const scan = async () => {
    if (!cvText.trim()) return toast.error("Please upload a file or paste your CV");
    if (!jdText.trim()) return toast.error("Please paste the job description");

    const usage = storage.getUsage();
    const userPlan = user?.plan || "free";
    if (userPlan === "free" && usage.scans >= 3) {
      setPricingOpen(true);
      return toast.error("Free limit: 3 scans/month. Upgrade to Premium for unlimited scans!");
    }

    setLoading(true); setResult(null);
    try {
      const prompt = `CV Content:\n${cvText.slice(0, 4000)}\n\nJob Description:\n${jdText.slice(0, 2000)}`;
      const raw      = await askGroq(SYSTEM, prompt, 1500);
      const feedback = parseJSON(raw);
      storage.addScan({ id: uid(), ...feedback, createdAt: new Date().toISOString() });
      storage.bumpScans();
      setResult(feedback);
      toast.success("Scan complete!");
    } catch (err) {
      toast.error("AI error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding:32, maxWidth:880, margin:"0 auto", fontFamily:"system-ui,sans-serif" }}>
      <h1 style={H1}>ATS Scanner</h1>
      <p style={SUB}>Upload your CV (PDF/DOCX) or paste text — AI scores your match and shows exactly what to fix.</p>

      {/* CV Input */}
      <div style={CARD}>
        <div style={{ display:"flex", gap:8, marginBottom:16 }}>
          {["paste","upload"].map(m=>(
            <button key={m} onClick={()=>setInputMode(m)} style={{
              padding:"8px 18px", border:"1.5px solid", borderRadius:8, cursor:"pointer",
              fontSize:13, fontWeight:500,
              borderColor: inputMode===m ? "#7c3aed" : "#e5e7eb",
              background:  inputMode===m ? "#f5f3ff"  : "#fff",
              color:       inputMode===m ? "#7c3aed"  : "#6b7280",
            }}>
              {m==="paste" ? "📋 Paste Text" : "📁 Upload File"}
            </button>
          ))}
        </div>

        {inputMode === "upload" ? (
          <div>
            <div onClick={()=>fileRef.current?.click()} style={{
              border:"2px dashed #c4b5fd", borderRadius:10, padding:"28px 20px",
              textAlign:"center", cursor:"pointer", background:"#faf5ff",
              transition:"border-color .2s",
            }}
            onMouseEnter={e=>e.currentTarget.style.borderColor="#7c3aed"}
            onMouseLeave={e=>e.currentTarget.style.borderColor="#c4b5fd"}>
              {extracting ? (
                <p style={{ color:"#7c3aed", fontWeight:600, margin:0 }}>⏳ Reading file...</p>
              ) : fileName ? (
                <div>
                  <p style={{ fontSize:22, margin:"0 0 6px" }}>✅</p>
                  <p style={{ fontWeight:600, color:"#4c1d95", margin:"0 0 4px" }}>{fileName}</p>
                  <p style={{ fontSize:12, color:"#6b7280", margin:0 }}>Click to change file</p>
                </div>
              ) : (
                <div>
                  <p style={{ fontSize:28, margin:"0 0 8px" }}>📄</p>
                  <p style={{ fontWeight:600, color:"#4c1d95", margin:"0 0 4px" }}>Click to upload CV</p>
                  <p style={{ fontSize:12, color:"#9ca3af", margin:0 }}>PDF, DOCX, or TXT supported</p>
                </div>
              )}
            </div>
            <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" onChange={handleFileUpload} style={{ display:"none" }}/>
            {cvText && (
              <div style={{ marginTop:10, background:"#f9fafb", borderRadius:8, padding:12, fontSize:12, color:"#6b7280", maxHeight:80, overflow:"hidden", position:"relative" }}>
                <strong style={{ color:"#374151" }}>Extracted text preview:</strong><br/>{cvText.slice(0,200)}...
              </div>
            )}
          </div>
        ) : (
          <textarea rows={10} value={cvText} onChange={e=>setCvText(e.target.value)}
            placeholder="Paste your full CV text here..."
            style={{ ...INP, resize:"vertical", fontFamily:"inherit" }}/>
        )}
      </div>

      {/* Job Description */}
      <div style={{ ...CARD, marginTop:16 }}>
        <label style={LBL}>Job Description</label>
        <textarea rows={7} value={jdText} onChange={e=>setJdText(e.target.value)}
          placeholder="Paste the job description here — the more detail, the better the analysis..."
          style={{ ...INP, resize:"vertical", fontFamily:"inherit" }}/>
      </div>

      <button onClick={scan} disabled={loading||extracting} style={PBTN(loading||extracting)}>
        {loading ? "⏳ Analyzing..." : extracting ? "⏳ Reading file..." : "🔍 Scan My CV"}
      </button>

      {/* ── Results ── */}
      {result && (
        <div style={{ marginTop:28, display:"flex", flexDirection:"column", gap:14 }}>

          {/* Score + summary */}
          <div style={CARD}>
            <div style={{ display:"flex", gap:24, alignItems:"center", flexWrap:"wrap" }}>
              <ScoreRing score={result.ats_score}/>
              <div style={{ flex:1 }}>
                <p style={{ fontSize:14, color:"#374151", lineHeight:1.8, margin:"0 0 12px" }}>{result.summary}</p>
                {/* Score bar */}
                <div style={{ background:"#f3f4f6", borderRadius:20, height:10, overflow:"hidden" }}>
                  <div style={{
                    width:`${result.ats_score}%`, height:"100%", borderRadius:20, transition:"width 1.2s ease",
                    background: result.ats_score>=70 ? "#16a34a" : result.ats_score>=50 ? "#d97706" : "#dc2626",
                  }}/>
                </div>
              </div>
            </div>
          </div>

          {/* Critical issues — shown prominently if any */}
          {result.critical_issues?.length > 0 && (
            <div style={{ ...CARD, background:"#fff1f2", borderColor:"#fca5a5", borderWidth:2 }}>
              <h3 style={SH("#b91c1c")}>🚨 Critical Issues — Fix These First</h3>
              {result.critical_issues.map((s,i)=>(
                <div key={i} style={{ display:"flex", gap:10, padding:"8px 0", borderBottom: i<result.critical_issues.length-1?"1px solid #fecaca":"none" }}>
                  <span style={{ color:"#b91c1c", fontWeight:700, flexShrink:0 }}>✗</span>
                  <p style={{ fontSize:13, color:"#374151", margin:0 }}>{s}</p>
                </div>
              ))}
            </div>
          )}

          {/* Missing keywords */}
          <div style={{ ...CARD, background:"#fff5f5", borderColor:"#fecaca" }}>
            <h3 style={SH("#dc2626")}>❌ Missing Keywords — Add to Your CV</h3>
            <div style={TAGS}>
              {result.missing_keywords?.map((kw,i)=>(
                <span key={i} style={{ ...TAG, background:"#fee2e2", color:"#b91c1c" }}>{kw}</span>
              ))}
            </div>
          </div>

          {/* Matched keywords */}
          <div style={{ ...CARD, background:"#f0fdf4", borderColor:"#bbf7d0" }}>
            <h3 style={SH("#15803d")}>✅ Matched Keywords — Already in Your CV</h3>
            <div style={TAGS}>
              {result.matched_keywords?.map((kw,i)=>(
                <span key={i} style={{ ...TAG, background:"#dcfce7", color:"#15803d" }}>{kw}</span>
              ))}
            </div>
          </div>

          {/* Suggestions */}
          <div style={{ ...CARD, background:"#fffbeb", borderColor:"#fde68a" }}>
            <h3 style={SH("#b45309")}>💡 How to Improve — Step by Step</h3>
            {result.suggestions?.map((s,i)=>(
              <div key={i} style={{ display:"flex", gap:10, padding:"8px 0", borderBottom: i<result.suggestions.length-1?"1px solid #fef3c7":"none" }}>
                <span style={{ background:"#f59e0b", color:"#fff", borderRadius:"50%", width:20, height:20,
                  display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, flexShrink:0 }}>{i+1}</span>
                <p style={{ fontSize:13, color:"#374151", margin:0, lineHeight:1.6 }}>{s}</p>
              </div>
            ))}
          </div>

          {/* Strengths */}
          <div style={{ ...CARD, background:"#eff6ff", borderColor:"#bfdbfe" }}>
            <h3 style={SH("#1d4ed8")}>⭐ Your Strengths</h3>
            {result.strengths?.map((s,i)=>(
              <p key={i} style={{ fontSize:13, color:"#374151", margin:"4px 0" }}>• {s}</p>
            ))}
          </div>

          {/* Formatting tips */}
          {result.formatting_tips?.length > 0 && (
            <div style={{ ...CARD, background:"#f5f3ff", borderColor:"#ddd6fe" }}>
              <h3 style={SH("#6d28d9")}>🎨 Formatting Tips</h3>
              {result.formatting_tips.map((s,i)=>(
                <p key={i} style={{ fontSize:13, color:"#374151", margin:"4px 0" }}>• {s}</p>
              ))}
            </div>
          )}

          {/* Scan again */}
          <button onClick={()=>{ setResult(null); setCvText(""); setJdText(""); setFileName(""); }}
            style={{ ...PBTN(false), marginTop:0 }}>
            🔄 Scan Another CV
          </button>
        </div>
      )}
      <PricingModal
        isOpen={pricingOpen}
        onClose={() => setPricingOpen(false)}
        targetPlan="premium"
      />
    </div>
  );
}

const H1   = { fontSize:24, fontWeight:700, color:"#1e1b4b", margin:"0 0 6px" };
const SUB  = { color:"#6b7280", marginBottom:20 };
const CARD = { background:"#fff", borderRadius:12, padding:20, border:"1.5px solid #ede9fe" };
const LBL  = { display:"block", fontSize:13, fontWeight:600, color:"#374151", marginBottom:8 };
const INP  = { width:"100%", border:"1.5px solid #e5e7eb", borderRadius:8, padding:"10px 12px", fontSize:14, outline:"none", boxSizing:"border-box" };
const PBTN = d => ({ width:"100%", marginTop:16, background:d?"#a78bfa":"#7c3aed", color:"#fff", border:"none", borderRadius:10, padding:"13px 0", fontSize:15, fontWeight:600, cursor:d?"not-allowed":"pointer" });
const SH   = c => ({ fontSize:14, fontWeight:700, color:c, margin:"0 0 12px" });
const TAGS = { display:"flex", flexWrap:"wrap", gap:8 };
const TAG  = { fontSize:12, padding:"4px 10px", borderRadius:20, fontWeight:500 };
