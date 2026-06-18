# CV Pakistan — Setup Guide

## No database. No paid API. 100% Free.

---

## Step 1 — Get Free Groq API Key (2 minutes)

1. Go to: https://console.groq.com
2. Sign up with Google
3. Click "API Keys" → "Create API Key"
4. Copy the key

---

## Step 2 — Add your key

```bash
cp .env.example .env
```
Open `.env` and paste your key:
```
REACT_APP_GROQ_API_KEY=gsk_xxxxxxxxxxxx
```

---

## Step 3 — Run the app

```bash
npm install
npm start
```
Opens at http://localhost:3000

---

## What's included

| Feature         | Status | Free limit   |
|-----------------|--------|--------------|
| ATS Scanner     | ✅     | 3/month      |
| CV Builder      | ✅     | Unlimited    |
| Mock Interview  | ✅     | 2/month      |
| Dashboard       | ✅     | Always free  |

---

## Groq free tier limits
- 14,400 requests/day
- No credit card needed
- Llama 3.3 70B model (very capable)

---

## To deploy (free hosting)

```bash
npm run build
```
Then upload `build/` folder to:
- **Vercel** (vercel.com) — recommended, free
- **Netlify** (netlify.com) — also free
