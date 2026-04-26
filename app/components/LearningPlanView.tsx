export default function LearningPlanView({ plan }: { plan: LearningPlan }) {
  return (
    <div className="bg-white rounded-2xl shadow-md p-6 flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-xl font-semibold text-gray-900">Learning plan</p>
        <p className="text-sm text-gray-600">
          {plan.totalWeeks} weeks • {plan.hoursPerWeek} hrs/week • Goal:{" "}
          <span className="font-medium">{plan.goal}</span>
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {plan.weeks.map((w) => (
          <div key={w.week} className="border border-gray-200 rounded-2xl p-4">
            <div className="flex flex-row items-center justify-between">
              <p className="font-semibold">Week {w.week}</p>
              <p className="text-sm text-gray-600">{w.estHours}h</p>
            </div>

            <div className="mt-3">
              <p className="text-sm font-medium text-gray-900">Focus</p>
              <ul className="list-disc pl-5 text-sm text-gray-700">
                {w.focus.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>

            <div className="mt-3">
              <p className="text-sm font-medium text-gray-900">Milestones</p>
              <ul className="list-disc pl-5 text-sm text-gray-700">
                {w.milestones.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>

            <div className="mt-3">
              <p className="text-sm font-medium text-gray-900">Resources</p>
              <div className="flex flex-col gap-2">
                {w.resources.map((r) => (
                  <div
                    key={`${w.week}-${r.title}`}
                    className="rounded-2xl bg-gray-50 p-3"
                  >
                    <div className="flex flex-row items-center justify-between gap-3">
                      <p className="font-medium text-gray-900">{r.title}</p>
                      <p className="text-xs text-gray-600">{r.estHours}h</p>
                    </div>
                    <p className="text-xs text-gray-600">
                      {r.type} •{" "}
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline"
                      >
                        open
                      </a>
                    </p>
                    <p className="text-sm text-gray-700 mt-1">{r.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {plan.notes?.length > 0 && (
        <div className="border border-gray-200 rounded-2xl p-4">
          <p className="font-semibold">Notes</p>
          <ul className="list-disc pl-5 text-sm text-gray-700 mt-2">
            {plan.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

