// ─────────────────────────────────────────────────────────────
// Groq API helper — FREE, fast, Llama 3.3 70B model
// Get your free key: https://console.groq.com  →  API Keys
// ─────────────────────────────────────────────────────────────

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL        = "llama-3.3-70b-versatile";  // best free model

// Your free Groq API key — get from console.groq.com
const GROQ_API_KEY = process.env.REACT_APP_GROQ_API_KEY || "YOUR_GROQ_KEY_HERE";

/**
 * Single call — returns text string
 */
export async function askGroq(systemPrompt, userMessage, maxTokens = 1500) {
  const res = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model:      MODEL,
      max_tokens: maxTokens,
      messages: [
        { role: "system",  content: systemPrompt },
        { role: "user",    content: userMessage  },
      ],
    }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || "Groq API error");
  }

  const data = await res.json();
  return data.choices[0].message.content;
}

/**
 * Streaming call — calls onChunk(text) as words arrive
 */
export async function streamGroq(systemPrompt, userMessage, onChunk) {
  const res = await fetch(GROQ_API_URL, {
    method: "POST",
    headers: {
      "Content-Type":  "application/json",
      "Authorization": `Bearer ${GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model:      MODEL,
      max_tokens: 1000,
      stream:     true,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user",   content: userMessage  },
      ],
    }),
  });

  if (!res.ok) throw new Error("Stream failed");

  const reader  = res.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    const lines = decoder.decode(value).split("\n").filter(l => l.startsWith("data: "));
    for (const line of lines) {
      const json = line.replace("data: ", "").trim();
      if (json === "[DONE]") return;
      try {
        const parsed = JSON.parse(json);
        const text   = parsed.choices?.[0]?.delta?.content;
        if (text) onChunk(text);
      } catch {}
    }
  }
}

/**
 * Safe JSON parse — Groq sometimes adds markdown backticks
 */
export function parseJSON(raw) {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}
