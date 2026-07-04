import type { DB, User } from "../types";
import {
  DEFAULT_MODEL,
  DEFAULT_ONBOARDING_QUESTIONS,
  DEFAULT_PROMPTS,
  DEFAULT_TOPICS,
} from "../defaults";
import { DEFAULT_COURSES } from "../courses";
import {
  DEFAULT_ENTITLEMENTS,
  DEFAULT_SUBSCRIPTION,
} from "../billing/types";

export function createSeedDB(): DB {
  return {
    config: {
      model: DEFAULT_MODEL,
      topics: DEFAULT_TOPICS,
      prompts: { ...DEFAULT_PROMPTS },
      activeOnboardingVersion: 1,
    },
    onboardingQuestionSets: [
      {
        version: 1,
        createdAt: new Date().toISOString(),
        questions: DEFAULT_ONBOARDING_QUESTIONS,
      },
    ],
    courses: structuredClone(DEFAULT_COURSES),
    users: [],
  };
}

export function normalizeUser(raw: User): User {
  return {
    ...raw,
    subscription: raw.subscription ?? DEFAULT_SUBSCRIPTION,
    entitlements: raw.entitlements ?? DEFAULT_ENTITLEMENTS,
    wrongAnswers: raw.wrongAnswers ?? [],
    stageExamHistory: raw.stageExamHistory ?? [],
    lessonCache: raw.lessonCache ?? {},
    progress: {
      completedLessons: raw.progress?.completedLessons ?? [],
      completedStages: raw.progress?.completedStages ?? [],
      passedStageExams: raw.progress?.passedStageExams ?? [],
      stageExamDailyCount: raw.progress?.stageExamDailyCount ?? {},
      xp: raw.progress?.xp ?? 0,
    },
    streak: raw.streak ?? { count: 0, lastActiveDay: null },
    quizHistory: raw.quizHistory ?? [],
    quizCache: raw.quizCache ?? {},
    roadmapStatus: raw.roadmapStatus ?? (raw.roadmap ? "ready" : "idle"),
    pendingNotifications: raw.pendingNotifications ?? [],
  };
}

export function migrateLegacyDB(db: DB): DB {
  if (!db.courses?.length) {
    db.courses = structuredClone(DEFAULT_COURSES);
  }
  if (!db.config.prompts.stageExam) {
    db.config.prompts.stageExam = DEFAULT_PROMPTS.stageExam;
  }
  db.users = db.users.map(normalizeUser);
  return db;
}
