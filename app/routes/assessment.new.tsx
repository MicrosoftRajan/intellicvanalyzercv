import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import Navbar from "~/components/Navbar";
import FileUploader from "~/components/FileUploader";
import { usePuterStore } from "~/lib/puter";
import { generateUUID } from "~/lib/utils";

export const meta = () => [
  { title: "HIREGPT | Skill Assessment" },
  {
    name: "description",
    content: "Conversationally assess skills and generate a learning plan.",
  },
];

export default function AssessmentNew() {
  const { auth, isLoading, error, init, fs, kv } = usePuterStore();
  const navigate = useNavigate();

  const [jobDescription, setJobDescription] = useState("");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [creating, setCreating] = useState(false);
  const [model, setModel] = useState("claude-sonnet-4");

  const canCreate = useMemo(() => {
    return jobDescription.trim().length > 40 && !!resumeFile && !creating;
  }, [jobDescription, resumeFile, creating]);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (!isLoading && !auth.isAuthenticated) {
      navigate("/auth?next=/assessment/new");
    }
  }, [isLoading, auth.isAuthenticated, navigate]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!resumeFile) return;

    setCreating(true);
    try {
      const uploaded = await fs.upload([resumeFile]);
      if (!uploaded) return;

      const id = generateUUID();
      const now = Date.now();

      const session: AssessmentSession = {
        id,
        createdAt: now,
        updatedAt: now,
        model,
        jobDescription: jobDescription.trim(),
        resume: {
          originalFileName: resumeFile.name,
          puterPath: uploaded.path,
        },
        state: {
          phase: "created",
          currentSkillId: null,
          questionIndexBySkillId: {},
        },
        skills: {
          required: [],
          derived: [],
          scores: {},
          gaps: [],
          adjacent: [],
        },
        chat: [
          {
            id: globalThis.crypto?.randomUUID
              ? globalThis.crypto.randomUUID()
              : `${now}-${Math.random().toString(16).slice(2)}`,
            role: "assistant",
            content:
              "Session created. Click “Start assessment” to extract skills and begin the conversation.",
            createdAt: now,
          },
        ],
        learningPlan: null,
      };

      await kv.set(`assessment:${id}`, JSON.stringify(session));
      navigate(`/assessment/${id}`);
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="bg-[url('/images/bg-main.svg')] bg-cover">
      <Navbar />

      <section className="main-section">
        <div className="page-heading py-16">
          <h1>Skill Assessment Agent</h1>
          <h2>
            Paste a job description and upload a resume. We’ll assess real
            proficiency and generate a personalized learning plan.
          </h2>
        </div>

        <div className="bg-white rounded-2xl shadow-md w-full max-w-4xl p-8 flex flex-col gap-6">
          {error && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 rounded-2xl p-4">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="flex flex-col gap-6 w-full">
            <div className="form-div">
              <label htmlFor="jd">Job description</label>
              <textarea
                id="jd"
                rows={10}
                placeholder="Paste the full job description here..."
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
              />
              <p className="text-sm text-gray-500">
                Tip: include responsibilities + required skills + nice-to-haves.
              </p>
            </div>

            <div className="form-div">
              <label htmlFor="model">AI model (via Puter)</label>
              <select
                id="model"
                className="w-full p-4 inset-shadow rounded-2xl focus:outline-none bg-white"
                value={model}
                onChange={(e) => setModel(e.target.value)}
              >
                <option value="claude-sonnet-4">Claude Sonnet 4</option>
                <option value="gpt-4.1-nano">OpenAI GPT-4.1 Nano</option>
                <option value="google/gemini-2.5-flash">
                  Google Gemini 2.5 Flash
                </option>
              </select>
              <p className="text-sm text-gray-500">
                Puter routes requests without API keys (user-pays model).
              </p>
            </div>

            <div className="form-div">
              <label htmlFor="resume-uploader">Upload resume (PDF)</label>
              <FileUploader onFileSelect={setResumeFile} />
              {resumeFile && (
                <p className="text-sm text-gray-600">
                  Selected: <span className="font-medium">{resumeFile.name}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="primary-button"
              disabled={!canCreate}
            >
              {creating ? "Creating session..." : "Create assessment session"}
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}

