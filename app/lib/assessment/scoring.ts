export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
export const clamp100 = (n: number) => Math.max(0, Math.min(100, n));

export function updateSkillScore({
  prev,
  incomingScore,
  incomingConfidence,
  evidence,
  gaps,
  now,
}: {
  prev: AssessmentScore | undefined;
  incomingScore: number;
  incomingConfidence: number;
  evidence: string[];
  gaps: string[];
  now: number;
}): AssessmentScore {
  const score = clamp100(incomingScore);
  const confidence = clamp01(incomingConfidence);

  if (!prev) {
    return {
      skillId: "",
      score,
      confidence,
      evidence: [...new Set(evidence)].slice(0, 8),
      gaps: [...new Set(gaps)].slice(0, 8),
      lastUpdatedAt: now,
    };
  }

  const wPrev = clamp01(prev.confidence);
  const wNew = confidence;
  const denom = wPrev + wNew || 1;

  const blended = (prev.score * wPrev + score * wNew) / denom;
  const nextConfidence = clamp01(Math.max(prev.confidence, confidence) * 0.95 + 0.05);

  return {
    ...prev,
    score: clamp100(blended),
    confidence: nextConfidence,
    evidence: [...new Set([...(prev.evidence ?? []), ...evidence])].slice(0, 10),
    gaps: [...new Set([...(prev.gaps ?? []), ...gaps])].slice(0, 10),
    lastUpdatedAt: now,
  };
}

export function deriveGaps(required: AssessmentSkill[], scores: Record<string, AssessmentScore>): AssessmentGap[] {
  const gaps: AssessmentGap[] = [];
  for (const s of required) {
    const sc = scores[s.id];
    if (!sc) {
      gaps.push({
        skillId: s.id,
        gapSummary: "Not assessed yet.",
        severity: "medium",
      });
      continue;
    }

    const severity: AssessmentGap["severity"] =
      sc.score < 40 ? "high" : sc.score < 70 ? "medium" : "low";

    if (severity !== "low") {
      gaps.push({
        skillId: s.id,
        gapSummary: sc.gaps?.[0] ?? "Needs improvement.",
        severity,
      });
    }
  }
  return gaps.sort((a, b) => (a.severity === b.severity ? 0 : a.severity === "high" ? -1 : 1));
}

