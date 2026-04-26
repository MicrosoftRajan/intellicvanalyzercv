import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Navbar from "~/components/Navbar";
import LearningPlanView from "~/components/LearningPlanView";
import SkillProgress from "~/components/SkillProgress";
import { usePuterStore } from "~/lib/puter";
import { deriveGaps } from "~/lib/assessment/scoring";
import { loadAssessmentSession } from "~/lib/assessment/session";

export const meta = () => [
  { title: "HIREGPT | Suggestions" },
  { name: "description", content: "Final suggestions and learning plan." },
];

export default function AssessmentSuggestions() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { auth, isLoading, error, init, kv } = usePuterStore();

  const [session, setSession] = useState<AssessmentSession | null>(null);

  const gaps = useMemo(() => {
    if (!session) return [];
    return deriveGaps(session.skills.required, session.skills.scores);
  }, [session]);

  const overall = useMemo(() => {
    if (!session) return null;
    const required = session.skills.required;
    if (required.length === 0) return null;
    const weights = required.reduce((acc, s) => acc + (s.weight || 0), 0) || 1;
    const sum = required.reduce((acc, s) => {
      const sc = session.skills.scores[s.id]?.score;
      const w = s.weight || 0;
      return acc + (typeof sc === "number" ? sc * w : 0);
    }, 0);
    return Math.round(sum / weights);
  }, [session]);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!isLoading && !auth.isAuthenticated) {
      navigate(`/auth?next=/assessment/${id}/suggestions`);
    }
  }, [isLoading, auth.isAuthenticated, navigate, id]);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const s = await loadAssessmentSession(kv, id);
      setSession(s);
    })();
  }, [id, kv]);

  if (!id) return null;

  return (
    <main className="bg-[url('/images/bg-main.svg')] bg-cover">
      <Navbar />

      <section className="main-section">
        <div className="w-full max-w-6xl flex flex-col gap-6">
          <div className="flex flex-row items-start justify-between gap-4 max-md:flex-col">
            <div className="flex flex-col gap-2">
              <h1 className="text-4xl">Final Suggestions</h1>
              <p className="text-sm text-gray-700">
                Session: <span className="font-mono">{id}</span>
                {session?.model ? (
                  <>
                    {" "}
                    • Model: <span className="font-mono">{session.model}</span>
                  </>
                ) : null}
              </p>
            </div>

            <div className="flex flex-row gap-2">
              <Link to={`/assessment/${id}`} className="primary-button w-fit opacity-90">
                Back to Chat
              </Link>
              <Link to="/assessment/new" className="primary-button w-fit opacity-90">
                New Session
              </Link>
            </div>
          </div>

          {error && (
            <div className="bg-yellow-50 border-2 border-black rounded-2xl p-4">
              {error}
            </div>
          )}

          {!session ? (
            <div className="bg-white border-2 border-black rounded-2xl p-6 neo-shadow">
              Loading session...
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <div className="lg:col-span-1 flex flex-col gap-4">
                <div className="bg-white border-2 border-black rounded-2xl p-4 neo-shadow">
                  <p className="text-lg font-black">Overall readiness</p>
                  <p className="text-5xl font-black mt-2">
                    {overall ?? "—"}
                    <span className="text-lg font-bold">/100</span>
                  </p>
                  <p className="text-sm text-gray-700 mt-2">
                    Weighted across required skills.
                  </p>
                </div>

                <SkillProgress
                  required={session.skills.required}
                  scores={session.skills.scores}
                  currentSkillId={session.state.currentSkillId}
                />

                <div className="bg-white border-2 border-black rounded-2xl p-4 neo-shadow">
                  <p className="text-lg font-black">Top gaps</p>
                  {gaps.length === 0 ? (
                    <p className="text-sm text-gray-700 mt-2">
                      No major gaps detected.
                    </p>
                  ) : (
                    <ul className="list-disc pl-5 text-sm text-gray-800 mt-2">
                      {gaps.slice(0, 8).map((g) => (
                        <li key={g.skillId}>
                          <span className="font-bold">{g.skillId}</span>:{" "}
                          {g.gapSummary} ({g.severity})
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>

              <div className="lg:col-span-2 flex flex-col gap-6">
                {session.learningPlan ? (
                  <LearningPlanView plan={session.learningPlan} />
                ) : (
                  <div className="bg-white border-2 border-black rounded-2xl p-6 neo-shadow">
                    <p className="text-lg font-black">Learning plan not generated</p>
                    <p className="text-sm text-gray-700 mt-2">
                      Go back to the chat and click “Generate plan”.
                    </p>
                  </div>
                )}

                <div className="bg-white border-2 border-black rounded-2xl p-6 neo-shadow">
                  <p className="text-lg font-black">Final recommendation</p>
                  <p className="text-sm text-gray-800 mt-2 whitespace-pre-wrap">
                    {gaps.length === 0
                      ? "You look ready for interviews. Do 1–2 mock interviews and keep building small projects to reinforce strengths."
                      : "Focus on the high-severity gaps first, then follow the learning plan. After week 1–2, re-run the assessment to measure improvement."}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

