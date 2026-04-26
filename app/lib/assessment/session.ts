export const assessmentKey = (id: string) => `assessment:${id}`;

export async function loadAssessmentSession(
  kv: { get: (key: string) => Promise<string | null | undefined> },
  id: string
): Promise<AssessmentSession | null> {
  const raw = await kv.get(assessmentKey(id));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AssessmentSession;
  } catch {
    return null;
  }
}

export async function saveAssessmentSession(
  kv: { set: (key: string, value: string) => Promise<boolean | undefined> },
  session: AssessmentSession
): Promise<void> {
  await kv.set(assessmentKey(session.id), JSON.stringify(session));
}

export function pushChat(
  session: AssessmentSession,
  msg: Omit<AssessmentChatMessage, "id" | "createdAt"> & {
    id?: string;
    createdAt?: number;
  }
): AssessmentSession {
  const now = msg.createdAt ?? Date.now();
  const next: AssessmentChatMessage = {
    id: msg.id ?? crypto.randomUUID(),
    role: msg.role,
    content: msg.content,
    skillId: msg.skillId ?? null,
    createdAt: now,
  };

  return {
    ...session,
    updatedAt: now,
    chat: [...session.chat, next],
  };
}

