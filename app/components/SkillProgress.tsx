import ScoreBadge from "~/components/ScoreBadge";
import { cn } from "~/lib/utils";

export default function SkillProgress({
  required,
  scores,
  currentSkillId,
}: {
  required: AssessmentSkill[];
  scores: AssessmentSession["skills"]["scores"];
  currentSkillId: string | null;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-md p-4 flex flex-col gap-3">
      <div className="flex flex-row items-center justify-between">
        <p className="text-lg font-semibold">Required skills</p>
        <p className="text-sm text-gray-500">
          {Object.keys(scores).length}/{required.length} scored
        </p>
      </div>

      <div className="flex flex-col gap-2">
        {required.map((s) => {
          const score = scores[s.id]?.score;
          const isCurrent = currentSkillId === s.id;
          return (
            <div
              key={s.id}
              className={cn(
                "flex flex-row items-center justify-between gap-3 rounded-2xl border p-3",
                isCurrent ? "border-indigo-300 bg-indigo-50" : "border-gray-200"
              )}
            >
              <div className="flex flex-col">
                <p className="font-medium text-gray-900">{s.name}</p>
                <p className="text-xs text-gray-500">
                  weight: {(s.weight * 100).toFixed(0)}%
                </p>
              </div>
              {typeof score === "number" ? (
                <ScoreBadge score={score} />
              ) : (
                <span className="text-xs text-gray-500">pending</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

