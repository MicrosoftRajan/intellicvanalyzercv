interface Resume {
    id: string;
    companyName?: string;
    jobTitle?: string;
    imagePath: string;
    resumePath: string;
    feedback: Feedback;
}

interface Feedback {
    overallScore: number;
    ATS: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
        }[];
    };
    toneAndStyle: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
            explanation: string;
        }[];
    };
    content: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
            explanation: string;
        }[];
    };
    structure: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
            explanation: string;
        }[];
    };
    skills: {
        score: number;
        tips: {
            type: "good" | "improve";
            tip: string;
            explanation: string;
        }[];
    };
}

type AssessmentPhase =
    | "created"
    | "extracting"
    | "assessing"
    | "planning"
    | "complete"
    | "error";

interface AssessmentSkill {
    id: string; // stable id, e.g. "react", "system_design"
    name: string; // display name
    category?: "must_have" | "nice_to_have" | "adjacent";
    weight: number; // 0..1
    rationale: string; // why this skill matters for JD
}

interface AssessmentScore {
    skillId: string;
    score: number; // 0..100
    confidence: number; // 0..1
    evidence: string[]; // short bullet evidence from conversation/resume
    gaps: string[]; // what is missing
    lastUpdatedAt: number;
}

interface AssessmentGap {
    skillId: string;
    gapSummary: string;
    severity: "low" | "medium" | "high";
}

interface AssessmentChatMessage {
    id: string;
    role: "user" | "assistant";
    content: string;
    skillId?: string | null;
    createdAt: number;
}

interface LearningPlanResource {
    title: string;
    url: string;
    type: "article" | "course" | "video" | "docs" | "project";
    reason: string;
    estHours: number;
}

interface LearningPlanWeek {
    week: number;
    focus: string[];
    milestones: string[];
    resources: LearningPlanResource[];
    estHours: number;
}

interface LearningPlan {
    totalWeeks: number;
    hoursPerWeek: number;
    goal: string;
    weeks: LearningPlanWeek[];
    notes: string[];
}

interface AssessmentSession {
    id: string;
    createdAt: number;
    updatedAt: number;
    model: string;
    jobDescription: string;
    resume: {
        originalFileName: string;
        puterPath: string;
    };
    state: {
        phase: AssessmentPhase;
        currentSkillId: string | null;
        questionIndexBySkillId: Record<string, number>;
    };
    skills: {
        required: AssessmentSkill[];
        derived: AssessmentSkill[];
        scores: Record<string, AssessmentScore>;
        gaps: AssessmentGap[];
        adjacent: AssessmentSkill[];
    };
    chat: AssessmentChatMessage[];
    learningPlan: LearningPlan | null;
}
