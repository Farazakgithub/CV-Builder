import React, { useState } from "react";
import toast from "react-hot-toast";
import { askGroq, streamGroq, parseJSON } from "../utils/groq";
import { storage, uid } from "../utils/storage";
import { useAuth }      from "../context/AuthContext";
import PricingModal     from "../components/PricingModal";

const Q_SYSTEM = `You are a Pakistani job interviewer. Generate 6 interview questions.
Reply ONLY in valid JSON — no markdown.
{ "questions": [{ "id":1,"question":"...","type":"behavioral|technical|situational","tip":"what interviewers want to hear" }] }`;

const FB_SYSTEM = `You are a friendly Pakistani interview coach.
After analyzing the candidate's answer, provide:
1. Honest feedback (what was good, what was weak)
2. An ideal model answer they should have given

Format your response EXACTLY like this — do not deviate:
FEEDBACK:
[2-3 sentences of specific feedback]

IDEAL ANSWER:
[A complete, well-structured ideal answer for this question, 3-5 sentences, professional tone]`;

const SCORE_SYSTEM = `You are a Pakistani HR expert. Evaluate this interview.
Reply ONLY in valid JSON — no markdown.
{ "overall_score":<0-100>,"verdict":"hired|maybe|not_yet","strengths":["..."],"improvements":["..."],"summary":"2-3 sentences" }`;

const ROLES    = ["Software Engineer","Business Analyst","Data Analyst","HR Executive","Marketing Manager","Accountant","Product Manager","Sales Executive","Network Engineer","UI/UX Designer"];
const COMPANIES = [
  { v:"bank",    l:"🏦 Bank (HBL, Meezan, UBL, MCB)" },
  { v:"tech",    l:"💻 Tech Company (Systems Ltd, NetSol)" },
  { v:"mnc",     l:"🌍 Multinational (Unilever, P&G, Shell)" },
  { v:"startup", l:"🚀 Startup" },
  { v:"govt",    l:"🏛️ Government / Public Sector" },
];

/* ── Parse feedback + ideal answer from AI response ─────────── */
function parseFeedbackAndIdeal(raw) {
  const fbMatch = raw.match(/FEEDBACK:\s*([\s\S]*?)(?=IDEAL ANSWER:|$)/i);
  const idMatch = raw.match(/IDEAL ANSWER:\s*([\s\S]*?)$/i);
  return {
    feedback:    fbMatch?.[1]?.trim() || raw,
    idealAnswer: idMatch?.[1]?.trim() || "",
  };
}

export default function MockInterview() {
  const { user }                        = useAuth();
  const [step,         setStep]         = useState("setup");
  const [role,         setRole]         = useState("");
  const [company,      setCompany]      = useState("tech");
  const [questions,    setQuestions]    = useState([]);
  const [current,      setCurrent]      = useState(0);
  const [answer,       setAnswer]       = useState("");
  const [allAnswers,   setAllAnswers]   = useState([]);
  const [feedback,     setFeedback]     = useState("");
  const [idealAnswer,  setIdealAnswer]  = useState("");
  const [streaming,    setStreaming]    = useState(false);
  const [finalResult,  setFinal]        = useState(null);
  const [loading,      setLoading]      = useState(false);
  const [showIdeal,    setShowIdeal]    = useState(false);
  const [pricingOpen,  setPricingOpen]  = useState(false);

  // Voice
  const [listening,    setListening]    = useState(false);

  const startVoice = () => {
    if (!("webkitSpeechRecognition" in window || "SpeechRecognition" in window))
      return toast.error("Voice not supported. Type your answer.");
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r  = new SR();
    r.lang = "en-US"; r.continuous = false;
    r.onresult = e => setAnswer(prev => prev + (prev?" ":"") + e.results[0][0].transcript);
    r.onend    = () => setListening(false);
    r.onerror  = () => setListening(false);
    r.start(); setListening(true);
  };

  const start = async () => {
    if (!role) return toast.error("Please select a role");
    const usage = storage.getUsage();
    const userPlan = user?.plan || "free";
    if (userPlan === "free" && usage.interviews >= 2) {
      setPricingOpen(true);
      return toast.error("Free limit: 2 interviews/month. Upgrade to Premium for unlimited interviews!");
    }
    setLoading(true);
    try {
      const raw  = await askGroq(Q_SYSTEM, `Role: ${role}, Company type: ${company}, Level: fresher/junior`, 800);
      const data = parseJSON(raw);
      setQuestions(data.questions); setAllAnswers([]);
      setCurrent(0); setFeedback(""); setIdealAnswer(""); setAnswer(""); setShowIdeal(false);
      setStep("interview"); storage.bumpInterviews();
    } catch (err) { toast.error("Could not load questions: " + err.message); }
    finally { setLoading(false); }
  };

  const submitAnswer = async () => {
    if (!answer.trim()) return toast.error("Please write or speak your answer first");
    const q = questions[current];
    setFeedback(""); setIdealAnswer(""); setStreaming(true); setShowIdeal(false);

    let fullText = "";
    try {
      await streamGroq(
        FB_SYSTEM,
        `Job Role: ${role} at a ${company} company\nQuestion: ${q.question}\nCandidate Answer: ${answer}`,
        (chunk) => {
          fullText += chunk;
          // Live update feedback while streaming
          const { feedback: fb } = parseFeedbackAndIdeal(fullText);
          setFeedback(fb);
        }
      );
      // Final parse after stream complete
      const { feedback: fb, idealAnswer: ia } = parseFeedbackAndIdeal(fullText);
      setFeedback(fb);
      setIdealAnswer(ia);
      setAllAnswers(prev => [...prev, { question: q.question, answer, feedback: fb, idealAnswer: ia }]);
    } catch { toast.error("Feedback failed — check your Groq API key"); }
    finally { setStreaming(false); }
  };

  const next = () => {
    if (current < questions.length - 1) {
      setCurrent(c => c+1); setAnswer(""); setFeedback(""); setIdealAnswer(""); setShowIdeal(false);
    }
  };

  const finish = async () => {
    setLoading(true);
    try {
      const summary = allAnswers.map((a,i) => `Q${i+1}: ${a.question}\nAnswer: ${a.answer}`).join("\n\n");
      const raw  = await askGroq(SCORE_SYSTEM, `Evaluate interview for ${role}:\n${summary}`, 800);
      const data = parseJSON(raw);
      storage.addInterview({ id:uid(), role, company, ...data, createdAt: new Date().toISOString() });
      setFinal(data); setStep("results");
    } catch { toast.error("Could not generate final score"); }
    finally { setLoading(false); }
  };

  /* ── Setup ── */
  if (step === "setup") return (
    <div style={{ padding:32, maxWidth:520, margin:"0 auto", fontFamily:"system-ui,sans-serif" }}>
      <h1 style={H1}>Mock Interview</h1>
      <p style={SUB}>AI asks real interview questions, gives feedback + shows ideal answers.</p>
      <div style={CARD}>
        <label style={LBL}>Job Role</label>
        <select value={role} onChange={e=>setRole(e.target.value)} style={{ ...INP, marginBottom:18 }}>
          <option value="">Select a role...</option>
          {ROLES.map(r=><option key={r}>{r}</option>)}
        </select>
        <label style={LBL}>Company Type</label>
        <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
          {COMPANIES.map(c=>(
            <button key={c.v} onClick={()=>setCompany(c.v)} style={{
              textAlign:"left", padding:"10px 14px", border:"1.5px solid", borderRadius:8, cursor:"pointer", fontSize:14,
              borderColor: company===c.v ? "#7c3aed" : "#e5e7eb",
              background:  company===c.v ? "#f5f3ff"  : "#fff",
              color:       company===c.v ? "#7c3aed"  : "#374151",
              fontWeight:  company===c.v ? 600 : 400,
            }}>{c.l}</button>
          ))}
        </div>
        <button onClick={start} disabled={loading} style={PBTN(loading)}>
          {loading ? "Preparing questions..." : "🎤 Start Interview"}
        </button>
      </div>
      <PricingModal
        isOpen={pricingOpen}
        onClose={() => setPricingOpen(false)}
        targetPlan="premium"
      />
    </div>
  );

  /* ── Interview ── */
  if (step === "interview") {
    const q = questions[current];
    const isLast = current === questions.length - 1;
    const canNext = feedback && !streaming;

    return (
      <div style={{ padding:32, maxWidth:700, margin:"0 auto", fontFamily:"system-ui,sans-serif" }}>
        {/* Progress */}
        <div style={{ display:"flex", gap:5, marginBottom:8 }}>
          {questions.map((_,i)=>(
            <div key={i} style={{ flex:1, height:5, borderRadius:3,
              background: i<current?"#7c3aed" : i===current?"#a78bfa" : "#e5e7eb" }}/>
          ))}
        </div>
        <p style={{ fontSize:12, color:"#9ca3af", marginBottom:20 }}>
          Question {current+1} of {questions.length} · <span style={{ textTransform:"capitalize" }}>{q?.type}</span>
        </p>

        {/* Question */}
        <div style={{ background:"#f5f3ff", border:"1.5px solid #ddd6fe", borderRadius:12, padding:"18px 20px", marginBottom:16 }}>
          <p style={{ fontSize:16, fontWeight:600, color:"#1e1b4b", margin:"0 0 8px", lineHeight:1.5 }}>{q?.question}</p>
          {q?.tip && <p style={{ fontSize:12, color:"#7c3aed", margin:0 }}>💡 Interviewer wants: {q.tip}</p>}
        </div>

        {/* Answer input */}
        <textarea rows={5} value={answer} onChange={e=>setAnswer(e.target.value)}
          placeholder="Type your answer here, or use the voice button..."
          style={{ ...INP, resize:"vertical", fontFamily:"inherit", marginBottom:10 }}/>

        <div style={{ display:"flex", gap:10, marginBottom:16 }}>
          <button onClick={startVoice} disabled={listening||streaming} style={{
            flex:1, border:"1.5px solid", borderRadius:8, padding:"10px 0", cursor:"pointer", fontSize:13, fontWeight:500,
            borderColor: listening?"#dc2626":"#e5e7eb",
            background:  listening?"#fff1f2":"#fff",
            color:       listening?"#dc2626":"#374151",
          }}>
            {listening ? "🔴 Listening..." : "🎤 Voice Answer"}
          </button>
          <button onClick={submitAnswer} disabled={streaming||!answer.trim()} style={{
            flex:2, background: streaming?"#a78bfa":"#7c3aed", color:"#fff", border:"none",
            borderRadius:8, padding:"10px 0", cursor:streaming?"not-allowed":"pointer", fontSize:14, fontWeight:600,
          }}>
            {streaming ? "Getting feedback..." : "Submit Answer"}
          </button>
        </div>

        {/* ── Feedback + Ideal Answer ── */}
        {(feedback || streaming) && (
          <div style={{ display:"flex", flexDirection:"column", gap:12, marginBottom:14 }}>

            {/* Feedback */}
            <div style={{ background:"#f9fafb", borderRadius:10, padding:16, border:"1px solid #e5e7eb" }}>
              <p style={{ fontSize:11, fontWeight:700, color:"#9ca3af", textTransform:"uppercase", letterSpacing:1, margin:"0 0 8px" }}>
                💬 AI Feedback
              </p>
              <p style={{ fontSize:14, color:"#374151", margin:0, lineHeight:1.8 }}>
                {feedback}
                {streaming && <span style={{ display:"inline-block", width:8, height:14, background:"#7c3aed", borderRadius:2, marginLeft:2, animation:"blink 1s infinite" }}>▍</span>}
              </p>
            </div>

            {/* Ideal Answer — shown after streaming done */}
            {!streaming && idealAnswer && (
              <div style={{ background:"#f0fdf4", borderRadius:10, border:"1.5px solid #86efac", overflow:"hidden" }}>
                <button onClick={()=>setShowIdeal(!showIdeal)} style={{
                  width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center",
                  padding:"12px 16px", background:"none", border:"none", cursor:"pointer",
                  fontSize:13, fontWeight:700, color:"#15803d",
                }}>
                  <span>✨ See Ideal Answer</span>
                  <span style={{ fontSize:16 }}>{showIdeal?"▲":"▼"}</span>
                </button>
                {showIdeal && (
                  <div style={{ padding:"0 16px 16px" }}>
                    <div style={{ borderTop:"1px solid #bbf7d0", paddingTop:12 }}>
                      <p style={{ fontSize:14, color:"#166534", lineHeight:1.8, margin:0 }}>{idealAnswer}</p>
                    </div>
                    <p style={{ fontSize:11, color:"#4ade80", margin:"10px 0 0", fontStyle:"italic" }}>
                      💡 Use this as a reference — adapt it in your own words next time
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Next / Finish */}
        {canNext && (
          <div style={{ display:"flex", gap:10 }}>
            {!isLast
              ? <button onClick={next} style={{ flex:1, background:"#111827", color:"#fff", border:"none", borderRadius:8, padding:"11px 0", fontSize:14, fontWeight:600, cursor:"pointer" }}>
                  Next Question →
                </button>
              : <button onClick={finish} disabled={loading} style={{ flex:1, background:"#059669", color:"#fff", border:"none", borderRadius:8, padding:"11px 0", fontSize:14, fontWeight:600, cursor:"pointer" }}>
                  {loading ? "Calculating score..." : "✅ Finish & Get Score"}
                </button>
            }
          </div>
        )}

        <style>{`@keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }`}</style>
      </div>
    );
  }

  /* ── Results ── */
  if (step === "results" && finalResult) {
    const verdictInfo = {
      hired:   { color:"#16a34a", label:"🎉 Would be hired!", bg:"#f0fdf4" },
      maybe:   { color:"#d97706", label:"🤔 Borderline — almost there", bg:"#fffbeb" },
      not_yet: { color:"#dc2626", label:"📚 Not yet — keep practising",  bg:"#fff5f5" },
    }[finalResult.verdict] || { color:"#374151", label:"Result", bg:"#f9fafb" };

    return (
      <div style={{ padding:32, maxWidth:680, margin:"0 auto", fontFamily:"system-ui,sans-serif" }}>
        <h1 style={H1}>Interview Results</h1>

        {/* Score card */}
        <div style={{ ...CARD, textAlign:"center", background:verdictInfo.bg, marginBottom:16 }}>
          <div style={{ fontSize:58, fontWeight:800, color:"#7c3aed", lineHeight:1 }}>{finalResult.overall_score}</div>
          <div style={{ fontSize:13, color:"#9ca3af", margin:"4px 0 10px" }}>out of 100</div>
          <div style={{ fontSize:20, fontWeight:700, color:verdictInfo.color, marginBottom:12 }}>{verdictInfo.label}</div>
          <p style={{ fontSize:14, color:"#374151", lineHeight:1.8, margin:0 }}>{finalResult.summary}</p>
        </div>

        {/* Strengths + Improvements */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14, marginBottom:16 }}>
          <div style={{ background:"#f0fdf4", borderRadius:10, padding:16, border:"1px solid #bbf7d0" }}>
            <h3 style={{ fontSize:13, fontWeight:700, color:"#15803d", margin:"0 0 10px" }}>✅ Strengths</h3>
            {finalResult.strengths?.map((s,i)=><p key={i} style={{ fontSize:13, margin:"4px 0", color:"#374151" }}>• {s}</p>)}
          </div>
          <div style={{ background:"#fff5f5", borderRadius:10, padding:16, border:"1px solid #fecaca" }}>
            <h3 style={{ fontSize:13, fontWeight:700, color:"#dc2626", margin:"0 0 10px" }}>📈 Areas to Improve</h3>
            {finalResult.improvements?.map((s,i)=><p key={i} style={{ fontSize:13, margin:"4px 0", color:"#374151" }}>• {s}</p>)}
          </div>
        </div>

        {/* Q&A Review — all questions with answers + ideal answers */}
        <div style={{ ...CARD, marginBottom:16 }}>
          <h3 style={{ fontSize:15, fontWeight:700, color:"#1e1b4b", margin:"0 0 16px" }}>📋 Full Review — All Questions</h3>
          {allAnswers.map((item, i) => (
            <div key={i} style={{ borderBottom: i<allAnswers.length-1?"1px solid #e5e7eb":"none", paddingBottom:16, marginBottom:16 }}>
              <p style={{ fontSize:12, fontWeight:700, color:"#7c3aed", margin:"0 0 6px" }}>Q{i+1}</p>
              <p style={{ fontSize:14, fontWeight:600, color:"#1e1b4b", margin:"0 0 8px" }}>{item.question}</p>

              {/* Their answer */}
              <div style={{ background:"#f9fafb", borderRadius:8, padding:"10px 12px", marginBottom:8 }}>
                <p style={{ fontSize:11, fontWeight:700, color:"#9ca3af", margin:"0 0 4px" }}>YOUR ANSWER</p>
                <p style={{ fontSize:13, color:"#374151", margin:0, lineHeight:1.7 }}>{item.answer}</p>
              </div>

              {/* Feedback */}
              <div style={{ background:"#fffbeb", borderRadius:8, padding:"10px 12px", marginBottom:8, border:"1px solid #fde68a" }}>
                <p style={{ fontSize:11, fontWeight:700, color:"#b45309", margin:"0 0 4px" }}>💬 FEEDBACK</p>
                <p style={{ fontSize:13, color:"#374151", margin:0, lineHeight:1.7 }}>{item.feedback}</p>
              </div>

              {/* Ideal answer */}
              {item.idealAnswer && (
                <div style={{ background:"#f0fdf4", borderRadius:8, padding:"10px 12px", border:"1px solid #86efac" }}>
                  <p style={{ fontSize:11, fontWeight:700, color:"#15803d", margin:"0 0 4px" }}>✨ IDEAL ANSWER</p>
                  <p style={{ fontSize:13, color:"#166534", margin:0, lineHeight:1.7 }}>{item.idealAnswer}</p>
                </div>
              )}
            </div>
          ))}
        </div>

        <button onClick={()=>{ setStep("setup"); setFinal(null); setAllAnswers([]); }}
          style={{ ...PBTN(false), marginTop:0 }}>
          🔄 Practice Again
        </button>
      </div>
    );
  }
}

const H1   = { fontSize:24, fontWeight:700, color:"#1e1b4b", margin:"0 0 6px" };
const SUB  = { color:"#6b7280", marginBottom:24 };
const CARD = { background:"#fff", borderRadius:12, padding:24, border:"1.5px solid #ede9fe" };
const LBL  = { display:"block", fontSize:12, fontWeight:600, color:"#374151", marginBottom:6 };
const INP  = { width:"100%", border:"1.5px solid #e5e7eb", borderRadius:8, padding:"10px 12px", fontSize:14, outline:"none", boxSizing:"border-box" };
const PBTN = d => ({ width:"100%", marginTop:20, background:d?"#a78bfa":"#7c3aed", color:"#fff", border:"none", borderRadius:10, padding:"13px 0", fontSize:15, fontWeight:600, cursor:d?"not-allowed":"pointer" });
