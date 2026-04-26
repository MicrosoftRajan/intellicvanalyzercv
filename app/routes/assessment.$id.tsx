import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Navbar from "~/components/Navbar";
import ChatThread from "~/components/ChatThread";
import ChatComposer from "~/components/ChatComposer";
import SkillProgress from "~/components/SkillProgress";
import LearningPlanView from "~/components/LearningPlanView";
import { usePuterStore } from "~/lib/puter";
import {
  evaluateAnswerPrompt,
  extractSkillsPrompt,
  learningPlanPrompt,
  nextQuestionPrompt,
} from "~/lib/assessment/prompts";
import { deriveGaps, updateSkillScore } from "~/lib/assessment/scoring";
import {
  loadAssessmentSession,
  pushChat,
  saveAssessmentSession,
} from "~/lib/assessment/session";

type Tab = "chat" | "results";

function extractJsonCandidate(text: string): string | null {
  if (!text) return null;

  const trimmed = text.trim();

  // Strip common code fences.
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const unfenced = fenceMatch?.[1]?.trim() ?? trimmed;

  const firstBrace = unfenced.indexOf("{");
  const lastBrace = unfenced.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) return null;

  return unfenced.slice(firstBrace, lastBrace + 1).trim();
}

function safeParseJson<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    const candidate = extractJsonCandidate(text);
    if (!candidate) return null;
    try {
      return JSON.parse(candidate) as T;
    } catch {
      return null;
    }
  }
}

function aiMessageToText(resp: AIResponse): string {
  const c = resp.message.content;
  if (typeof c === "string") return c;
  if (Array.isArray(c) && c.length > 0) {
    const first = c[0];
    if (typeof first === "string") return first;
    if (first && typeof first.text === "string") return first.text;
  }
  return "";
}

export default function AssessmentSessionRoute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth, isLoading, error, init, kv, ai } = usePuterStore();

  const [tab, setTab] = useState<Tab>("chat");
  const [session, setSession] = useState<AssessmentSession | null>(null);
  const [busy, setBusy] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState<{
    skillId: string;
    question: string;
    rubric: { signal: string; points: number }[];
    stopAfterThis: boolean;
    difficulty: "basic" | "intermediate" | "advanced";
  } | null>(null);

  const requiredSkills = session?.skills.required ?? [];
  const scores = session?.skills.scores ?? {};
  const currentSkill = useMemo(() => {
    if (!session?.state.currentSkillId) return null;
    return requiredSkills.find((s) => s.id === session.state.currentSkillId) ?? null;
  }, [session?.state.currentSkillId, requiredSkills]);

  const model = session?.model ?? "claude-sonnet-4";

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const s = await loadAssessmentSession(kv, id);
      setSession(s);
    })();
  }, [id, kv]);

  useEffect(() => {
    if (!isLoading && !auth.isAuthenticated) {
      navigate(`/auth?next=/assessment/${id}`);
    }
  }, [isLoading, auth.isAuthenticated, navigate, id]);

  const startAssessment = async () => {
    if (!session || busy) return;
    setBusy(true);
    try {
      let next = pushChat(session, {
        role: "assistant",
        content: "Extracting required skills from the job description...",
      });
      next.state.phase = "extracting";
      await saveAssessmentSession(kv, next);
      setSession(next);

      const parseExtracted = (resp: AIResponse) =>
        safeParseJson<{
          required: AssessmentSkill[];
          adjacent: AssessmentSkill[];
        }>(aiMessageToText(resp));

      let resp = (await ai.chat(extractSkillsPrompt(next.jobDescription), {
        model,
      })) as AIResponse;

      let parsed = parseExtracted(resp);
      if (!parsed) {
        // one lightweight retry (models sometimes prepend text on first try)
        resp = (await ai.chat(extractSkillsPrompt(next.jobDescription), {
          model,
        })) as AIResponse;
        parsed = parseExtracted(resp);
      }

      if (!parsed) {
        next = pushChat(next, {
          role: "assistant",
          content:
            "I couldn’t parse the skill extraction output. Please try again.",
        });
        next.state.phase = "error";
        await saveAssessmentSession(kv, next);
        setSession(next);
        return;
      }

      next.skills.required = parsed.required ?? [];
      next.skills.adjacent = parsed.adjacent ?? [];
      next.state.phase = "assessing";
      next.state.currentSkillId = next.skills.required[0]?.id ?? null;
      next.state.questionIndexBySkillId = {};

      next = pushChat(next, {
        role: "assistant",
        content:
          "Great. I’ll ask a few questions per required skill and score your proficiency.",
      });

      await saveAssessmentSession(kv, next);
      setSession(next);

      await askNextQuestion(next);
    } finally {
      setBusy(false);
    }
  };

  const askNextQuestion = async (s: AssessmentSession) => {
    if (!s.state.currentSkillId) return;
    const skill =
      s.skills.required.find((x) => x.id === s.state.currentSkillId) ?? null;
    if (!skill) return;

    const alreadyAsked = s.state.questionIndexBySkillId[skill.id] ?? 0;

    const resp = (await ai.chat(
      nextQuestionPrompt({
        jobDescription: s.jobDescription,
        skill,
        history: s.chat,
        alreadyAskedCount: alreadyAsked,
      }),
      { model }
    )) as AIResponse;

    const parsed = safeParseJson<{
      question: string;
      difficulty: "basic" | "intermediate" | "advanced";
      rubric: { signal: string; points: number }[];
      stopAfterThis: boolean;
    }>(aiMessageToText(resp));

    if (!parsed?.question || !parsed?.rubric) {
      const next = pushChat(s, {
        role: "assistant",
        content:
          "I had trouble generating the next question. Please click “Ask next question” again.",
      });
      await saveAssessmentSession(kv, next);
      setSession(next);
      return;
    }

    const next = pushChat(s, {
      role: "assistant",
      content: parsed.question,
      skillId: skill.id,
    });

    next.state.questionIndexBySkillId[skill.id] = alreadyAsked + 1;
    await saveAssessmentSession(kv, next);
    setSession(next);
    setCurrentQuestion({
      skillId: skill.id,
      question: parsed.question,
      rubric: parsed.rubric,
      stopAfterThis: !!parsed.stopAfterThis,
      difficulty: parsed.difficulty,
    });
  };

  const advanceSkillIfNeeded = (s: AssessmentSession) => {
    const idx = s.skills.required.findIndex((x) => x.id === s.state.currentSkillId);
    const nextIdx = idx + 1;
    if (nextIdx < s.skills.required.length) {
      s.state.currentSkillId = s.skills.required[nextIdx].id;
      return { done: false };
    }
    s.state.currentSkillId = null;
    return { done: true };
  };

  const generatePlan = async (s: AssessmentSession) => {
    let next = pushChat(s, {
      role: "assistant",
      content: "Generating your personalized learning plan...",
    });
    next.state.phase = "planning";
    next.skills.gaps = deriveGaps(next.skills.required, next.skills.scores);
    await saveAssessmentSession(kv, next);
    setSession(next);

    const roleGuess =
      next.skills.required?.map((x) => x.name).slice(0, 3).join(", ") ||
      "target role";

    const resp = (await ai.chat(
      learningPlanPrompt({
        targetRole: roleGuess,
        hoursPerWeek: 6,
        required: next.skills.required,
        scores: next.skills.scores,
        gaps: next.skills.gaps,
        adjacent: next.skills.adjacent,
      }),
      { model }
    )) as AIResponse;

    const parsed = safeParseJson<LearningPlan>(aiMessageToText(resp));
    if (!parsed) {
      next = pushChat(next, {
        role: "assistant",
        content:
          "I couldn’t parse the learning plan output. You can click “Generate plan” again.",
      });
      next.state.phase = "error";
      await saveAssessmentSession(kv, next);
      setSession(next);
      return;
    }

    next.learningPlan = parsed;
    next.state.phase = "complete";
    next = pushChat(next, {
      role: "assistant",
      content: "Done. Switch to Results to see your skill gaps and learning plan.",
    });
    await saveAssessmentSession(kv, next);
    setSession(next);
    setTab("results");
    navigate(`/assessment/${next.id}/suggestions`);
  };

  const onSend = async (text: string) => {
    if (!session || !currentQuestion || busy) return;
    setBusy(true);
    try {
      let next = pushChat(session, {
        role: "user",
        content: text,
        skillId: currentQuestion.skillId,
      });
      await saveAssessmentSession(kv, next);
      setSession(next);

      const skill =
        next.skills.required.find((x) => x.id === currentQuestion.skillId) ?? null;
      if (!skill) return;

      const resp = (await ai.chat(
        evaluateAnswerPrompt({
          jobDescription: next.jobDescription,
          skill,
          question: currentQuestion.question,
          rubric: currentQuestion.rubric,
          answer: text,
        }),
        { model }
      )) as AIResponse;

      const parsed = safeParseJson<{
        score: number;
        confidence: number;
        evidence: string[];
        gaps: string[];
        reason: string;
        followUpNeeded: boolean;
      }>(aiMessageToText(resp));

      if (!parsed) {
        next = pushChat(next, {
          role: "assistant",
          content:
            "I couldn’t parse the evaluation output. Please answer again or click “Ask next question”.",
          skillId: currentQuestion.skillId,
        });
        await saveAssessmentSession(kv, next);
        setSession(next);
        return;
      }

      const prev = next.skills.scores[currentQuestion.skillId];
      const updated = updateSkillScore({
        prev,
        incomingScore: parsed.score,
        incomingConfidence: parsed.confidence,
        evidence: parsed.evidence ?? [],
        gaps: parsed.gaps ?? [],
        now: Date.now(),
      });
      updated.skillId = currentQuestion.skillId;
      next.skills.scores[currentQuestion.skillId] = updated;

      next = pushChat(next, {
        role: "assistant",
        content: parsed.reason,
        skillId: currentQuestion.skillId,
      });

      await saveAssessmentSession(kv, next);
      setSession(next);

      const askedCount = next.state.questionIndexBySkillId[currentQuestion.skillId] ?? 0;
      const shouldStopSkill =
        currentQuestion.stopAfterThis || (askedCount >= 3 && updated.confidence >= 0.6);

      setCurrentQuestion(null);

      if (shouldStopSkill) {
        const { done } = advanceSkillIfNeeded(next);
        await saveAssessmentSession(kv, next);
        setSession({ ...next });
        if (done) {
          await generatePlan(next);
          return;
        }
      }

      await askNextQuestion(next);
    } finally {
      setBusy(false);
    }
  };

  if (!id) return null;

  return (
    <main className="bg-[url('/images/bg-main.svg')] bg-cover">
      <Navbar />

      <section className="main-section">
        <div className="w-full max-w-6xl flex flex-col gap-6">
          <div className="flex flex-row items-center justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h1 className="text-4xl">Assessment Session</h1>
              <p className="text-sm text-gray-600">
                Session: <span className="font-mono">{id}</span>
              </p>
            </div>

            <div className="flex flex-row gap-2">
              <button
                className={`primary-button w-fit ${tab === "chat" ? "" : "opacity-80"}`}
                type="button"
                onClick={() => setTab("chat")}
              >
                Chat
              </button>
              <button
                className={`primary-button w-fit ${tab === "results" ? "" : "opacity-80"}`}
                type="button"
                onClick={() => setTab("results")}
              >
                Results
              </button>
              <Link to="/assessment/new" className="primary-button w-fit opacity-90">
                New
              </Link>
            </div>
          </div>

          {error && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-2xl p-4">
              {error}
            </div>
          )}

          {!session ? (
            <div className="bg-white rounded-2xl shadow-md p-6">
              Loading session...
            </div>
          ) : tab === "chat" ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-1 flex flex-col gap-4">
                <SkillProgress
                  required={session.skills.required}
                  scores={session.skills.scores}
                  currentSkillId={session.state.currentSkillId}
                />

                <div className="bg-white rounded-2xl shadow-md p-4 flex flex-col gap-3">
                  <p className="font-semibold">Controls</p>
                  {session.skills.required.length === 0 ? (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={startAssessment}
                      disabled={busy}
                    >
                      {busy ? "Working..." : "Start assessment"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="primary-button"
                      onClick={() => askNextQuestion(session)}
                      disabled={busy || !session.state.currentSkillId}
                    >
                      Ask next question
                    </button>
                  )}

                  {session.state.phase !== "complete" && (
                    <button
                      type="button"
                      className="primary-button opacity-90"
                      onClick={() => generatePlan(session)}
                      disabled={busy || session.skills.required.length === 0}
                    >
                      Generate plan
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-2 bg-white rounded-2xl shadow-md p-6 flex flex-col gap-4">
                <ChatThread messages={session.chat} />
                <div className="pt-2 border-t border-gray-200">
                  <ChatComposer
                    disabled={busy || !currentQuestion}
                    placeholder={
                      currentQuestion
                        ? "Answer the question above..."
                        : "Click “Start assessment” to begin."
                    }
                    onSend={onSend}
                  />
                  {currentQuestion && (
                    <p className="text-xs text-gray-500 mt-2">
                      Current skill:{" "}
                      <span className="font-medium">
                        {currentSkill?.name ?? currentQuestion.skillId}
                      </span>{" "}
                      • difficulty: {currentQuestion.difficulty}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-1 flex flex-col gap-4">
                <SkillProgress
                  required={session.skills.required}
                  scores={session.skills.scores}
                  currentSkillId={session.state.currentSkillId}
                />
                <div className="bg-white rounded-2xl shadow-md p-4">
                  <p className="font-semibold">Gaps</p>
                  <ul className="list-disc pl-5 text-sm text-gray-700 mt-2">
                    {deriveGaps(session.skills.required, session.skills.scores).map(
                      (g) => (
                        <li key={g.skillId}>
                          <span className="font-medium">{g.skillId}</span>:{" "}
                          {g.gapSummary} ({g.severity})
                        </li>
                      )
                    )}
                  </ul>
                </div>
              </div>
              <div className="lg:col-span-2">
                {session.learningPlan ? (
                  <LearningPlanView plan={session.learningPlan} />
                ) : (
                  <div className="bg-white rounded-2xl shadow-md p-6">
                    <p className="font-semibold">No learning plan yet</p>
                    <p className="text-sm text-gray-600 mt-1">
                      Go back to Chat and click “Generate plan”.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

