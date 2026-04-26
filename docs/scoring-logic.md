## Scoring logic (implemented)

## Puter.js “free AI / no API keys” note
This project uses **Puter.js** to call major models (OpenAI/Anthropic/Gemini/etc.) directly from the frontend using the **user-pays** model (no developer API keys or backend required).

### 1) Skill extraction
- Input: Job Description text.
- Output: 6–10 required skills with weights (must-have / nice-to-have) + adjacent skills.

Implemented in:
- `app/lib/assessment/prompts.ts` (`extractSkillsPrompt`)

### 2) Conversational assessment loop
For each required skill:

1. **Question generation**
   - LLM generates a single question + difficulty + rubric.
   - Implemented in `nextQuestionPrompt`.

2. **Answer evaluation**
   - LLM grades the answer and returns:
     - `score` (0–100)
     - `confidence` (0–1)
     - `evidence[]` (short bullets)
     - `gaps[]` (short bullets)
   - Implemented in `evaluateAnswerPrompt`.

3. **Score aggregation**
   - Rolling score per skill using confidence-weighted blending.
   - Evidence/gaps are merged and de-duplicated.
   - Implemented in `app/lib/assessment/scoring.ts` (`updateSkillScore`).

Stop criteria (pragmatic prototype):
- After ~3 questions per skill, stop if confidence is reasonable; then move to next skill.

### 3) Gap detection
- If a required skill is unassessed → gap severity = medium (prototype default).
- If assessed score < 40 → high; 40–70 → medium; ≥ 70 → low.

Implemented in:
- `app/lib/assessment/scoring.ts` (`deriveGaps`)

### 4) Learning plan generation
- Input: required skills + per-skill scores + derived gaps + adjacent skills.
- Output: 2–8 week plan with weekly hours, milestones, and curated resources.

Implemented in:
- `app/lib/assessment/prompts.ts` (`learningPlanPrompt`)

