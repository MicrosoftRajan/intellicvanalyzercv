import { cn } from "~/lib/utils";

export default function ChatThread({
  messages,
}: {
  messages: AssessmentChatMessage[];
}) {
  return (
    <div className="flex flex-col gap-3 w-full">
      {messages.map((m) => {
        const isUser = m.role === "user";
        return (
          <div
            key={m.id}
            className={cn(
              "flex w-full",
              isUser ? "justify-end" : "justify-start"
            )}
          >
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-3 shadow-sm border",
                isUser
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white text-gray-900 border-gray-200"
              )}
            >
              {m.skillId && (
                <p
                  className={cn(
                    "text-xs mb-1 opacity-80",
                    isUser ? "text-indigo-100" : "text-gray-500"
                  )}
                >
                  Skill: {m.skillId}
                </p>
              )}
              <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
              <p
                className={cn(
                  "text-[11px] mt-2 opacity-70",
                  isUser ? "text-indigo-100" : "text-gray-500"
                )}
              >
                {new Date(m.createdAt).toLocaleString()}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

