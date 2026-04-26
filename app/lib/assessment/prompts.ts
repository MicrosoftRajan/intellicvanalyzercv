const jsonOnly = `
Return ONLY valid JSON.
Do not wrap in backticks.
Do not include any commentary or additional text.
`;

export const extractSkillsPrompt = (jobDescription: string) => `
You are an expert interviewer and hiring manager.
Extract the skills required for this job description.

JobDescription:
${jobDescription}

Return JSON matching this schema:
{
  "required": [
    {
      "id": "string",
      "name": "string",
      "category": "must_have" | "nice_to_have",
      "weight": number,
      "rationale": "string"
    }
  ],
  "adjacent": [
    {
      "id": "string",
      "name": "string",
      "category": "adjacent",
      "weight": number,
      "rationale": "string"
    }
  ]
}

Constraints:
- 6-10 required skills total, mix must_have and nice_to_have.
- weights should sum to ~1 across required skills (approx is fine).
- ids must be stable lowercase with underscores (e.g. "react", "system_design", "sql").

${jsonOnly}
`;

export const nextQuestionPrompt = ({
  jobDescription,
  skill,
  history,
  alreadyAskedCount,
}: {
  jobDescription: string;
  skill: AssessmentSkill;
  history: AssessmentChatMessage[];
  alreadyAskedCount: number;
}) => `
You are running a skill assessment interview.

JobDescription:
${jobDescription}

TargetSkill:
${JSON.stringify(skill)}

ConversationSoFar:
${JSON.stringify(history.slice(-12))}

Return JSON matching this schema:
{
  "question": "string",
  "difficulty": "basic" | "intermediate" | "advanced",
  "rubric": [
    { "signal": "string", "points": number }
  ],
  "stopAfterThis": boolean
}

Guidance:
- Ask ONE question at a time.
- Increase difficulty if user is doing well.
- If alreadyAskedCount >= 3, set stopAfterThis=true unless there is low confidence.

${jsonOnly}
`;

export const evaluateAnswerPrompt = ({
  jobDescription,
  skill,
  question,
  rubric,
  answer,
}: {
  jobDescription: string;
  skill: AssessmentSkill;
  question: string;
  rubric: { signal: string; points: number }[];
  answer: string;
}) => `
You are grading an interview answer.

JobDescription:
${jobDescription}

Skill:
${JSON.stringify(skill)}

Question:
${question}

Rubric:
${JSON.stringify(rubric)}

CandidateAnswer:
${answer}

Return JSON matching this schema:
{
  "score": number,
  "confidence": number,
  "evidence": ["string"],
  "gaps": ["string"],
  "reason": "string",
  "followUpNeeded": boolean
}

Constraints:
- score is 0..100
- confidence is 0..1
- evidence and gaps should be short bullet-like strings (max 5 each)

${jsonOnly}
`;

export const learningPlanPrompt = ({
  targetRole,
  hoursPerWeek,
  required,
  scores,
  gaps,
  adjacent,
}: {
  targetRole: string;
  hoursPerWeek: number;
  required: AssessmentSkill[];
  scores: Record<string, AssessmentScore>;
  gaps: AssessmentGap[];
  adjacent: AssessmentSkill[];
}) => `
You are a personalized learning coach.
Create a realistic plan focused on the highest-impact gaps and adjacent skills.

TargetRole:
${targetRole}

HoursPerWeek:
${hoursPerWeek}

RequiredSkills:
${JSON.stringify(required)}

Scores:
${JSON.stringify(scores)}

Gaps:
${JSON.stringify(gaps)}

AdjacentSkills:
${JSON.stringify(adjacent)}

Return JSON matching this schema:
{
  "totalWeeks": number,
  "hoursPerWeek": number,
  "goal": "string",
  "weeks": [
    {
      "week": number,
      "focus": ["string"],
      "milestones": ["string"],
      "resources": [
        { "title": "string", "url": "string", "type": "article"|"course"|"video"|"docs"|"project", "reason": "string", "estHours": number }
      ],
      "estHours": number
    }
  ],
  "notes": ["string"]
}

Constraints:
- totalWeeks should be 2..8
- include 2-5 resources per week with REALISTIC URLs (official docs preferred)
- estHours per week should be close to hoursPerWeek

${jsonOnly}
`;

