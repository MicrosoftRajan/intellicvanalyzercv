<div align="center">

  ### Catalyst: AI Skill Assessment & Personalized Learning Plan Agent

  **Tech Stack:** React • Tailwind CSS • TypeScript • Puter.js

</div>

---

## ✨ Overview

A resume tells you what someone claims to know — not how well they actually know it.

This app takes a **Job Description** and a candidate’s **resume**, then:

- conversationally assesses **real proficiency** on required skills
- identifies **gaps**
- generates a **personalized learning plan** focused on adjacent skills the candidate can realistically acquire (with curated resources and time estimates)

---

## ✅ What’s included (submission requirements)

- **Working prototype**: local setup below (add deployed URL before submission)
- **Source code**: this repository
- **Architecture diagram**: `docs/architecture.mmd`
- **Scoring/logic description**: sections below + `docs/scoring-logic.md`
- **Sample inputs/outputs**: `docs/sample-inputs.md`, `docs/sample-outputs.md`
- **Demo video outline (3–5 min)**: `docs/demo-script.md`

---

## ⚙️ Tech Stack

- **[React](https://react.dev/)**
- **[React Router v7](https://reactrouter.com/)**
- **[Puter.js](https://docs.puter.com/)** (auth + FS + KV + AI in-browser)
- **[Tailwind CSS](https://tailwindcss.com/)**
- **TypeScript**

---

## 🚀 Running locally

### Prerequisites

- Node.js + npm

### Install & run

```bash
npm install
npm run dev
```

Open `http://localhost:5173`.

---

## 🧭 Step-by-step plan (what happens in the app)

### Step 1 — Sign in (Puter)

1. Open `/auth`
2. Click **Log In**

This enables Puter features used by the app:
- Auth
- File Storage (resume upload)
- KV storage (sessions)
- AI calls (skill extraction, evaluation, learning plan)

### Step 2 — Create a new assessment session

1. Open `/assessment/new`
2. Paste the **Job Description**
3. Choose an **AI model** (Claude / GPT / Gemini via Puter)
4. Upload the candidate **resume PDF**
5. Click **Create assessment session**

This creates a persisted session in Puter KV:
- key: `assessment:{id}`

### Step 3 — Conversational skill assessment

1. You will land on `/assessment/:id`
2. Click **Start assessment**
3. Answer the questions in the chat (the agent asks skill-by-skill)

Behind the scenes the agent performs:
- skill extraction from JD
- question generation + rubric
- answer evaluation → `score` + `confidence` + `evidence` + `gaps`

### Step 4 — Generate learning plan + final output

1. Click **Generate plan**
2. The app automatically opens the final compiled page:
   - `/assessment/:id/suggestions`

The Suggestions page compiles:
- overall readiness score (weighted)
- skill matrix (scores)
- gap list
- personalized learning plan (weeks + resources + hours)

---

## 🧠 Scoring / Logic (brief)

- **Skill extraction**: LLM extracts 6–10 required skills with weights.
- **Assessment loop**: question + rubric → evaluate answer → update score (0–100) with confidence weighting.
- **Gaps**: derived from low scores and/or unassessed required skills.
- **Learning plan**: 2–8 week plan from gaps + adjacent skills, with curated resources and hour estimates.

Key implementation files:
- `app/lib/assessment/prompts.ts`
- `app/lib/assessment/scoring.ts`
- `app/lib/assessment/session.ts`

Routes:
- `/assessment/new` → `app/routes/assessment.new.tsx`
- `/assessment/:id` → `app/routes/assessment.$id.tsx`
- `/assessment/:id/suggestions` → `app/routes/assessment.$id.suggestions.tsx`

---

## 🎥 3–5 minute demo (fast checklist)

1. `/auth` → log in
2. `/assessment/new` → paste JD + upload resume + create session
3. `/assessment/:id` → start assessment → answer 2–3 questions
4. Click **Generate plan**
5. `/assessment/:id/suggestions` → show final compiled output

---

## 🏗️ Architecture

See `docs/architecture.mmd`.
