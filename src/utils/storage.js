// ─────────────────────────────────────────────────────────────
// Local storage helper — replaces database completely
// Data stays in browser, survives refresh
// ─────────────────────────────────────────────────────────────

export const storage = {
  // ── Generic ──────────────────────────────────────────────
  get:    (key)        => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set:    (key, val)   => localStorage.setItem(key, JSON.stringify(val)),
  remove: (key)        => localStorage.removeItem(key),

  // ── User ─────────────────────────────────────────────────
  getUser:   ()       => storage.get("cvpk_user"),
  setUser:   (u)      => storage.set("cvpk_user", u),
  clearUser: ()       => storage.remove("cvpk_user"),

  // ── CVs ──────────────────────────────────────────────────
  getCVs:    ()       => storage.get("cvpk_cvs") || [],
  saveCV:    (cv)     => {
    const cvs = storage.getCVs();
    const idx = cvs.findIndex(c => c.id === cv.id);
    if (idx >= 0) cvs[idx] = cv; else cvs.unshift(cv);
    storage.set("cvpk_cvs", cvs);
    return cv;
  },
  deleteCV:  (id)     => storage.set("cvpk_cvs", storage.getCVs().filter(c => c.id !== id)),

  // ── ATS Scans ─────────────────────────────────────────────
  getScans:  ()       => storage.get("cvpk_scans") || [],
  addScan:   (scan)   => {
    const scans = storage.getScans();
    scans.unshift(scan);
    storage.set("cvpk_scans", scans.slice(0, 20)); // keep last 20
    return scan;
  },

  // ── Interviews ────────────────────────────────────────────
  getInterviews: ()     => storage.get("cvpk_interviews") || [],
  addInterview:  (iv)   => {
    const list = storage.getInterviews();
    list.unshift(iv);
    storage.set("cvpk_interviews", list.slice(0, 10));
    return iv;
  },

  // ── Free tier count (resets monthly) ─────────────────────
  getUsage: () => {
    const u = storage.get("cvpk_usage");
    const now = new Date();
    if (!u || u.month !== now.getMonth()) {
      const fresh = { month: now.getMonth(), scans: 0, interviews: 0 };
      storage.set("cvpk_usage", fresh);
      return fresh;
    }
    return u;
  },
  bumpScans:      () => { const u = storage.getUsage(); u.scans++;      storage.set("cvpk_usage", u); },
  bumpInterviews: () => { const u = storage.getUsage(); u.interviews++; storage.set("cvpk_usage", u); },
};

// ── Generate simple unique IDs without any library ────────────
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
