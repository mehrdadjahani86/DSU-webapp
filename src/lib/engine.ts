import { getDB, mutate } from "./db";
import { callJson, renderTemplate } from "./ai";
import { newId, todayStr, dayDiff } from "./util";
import type {
  DiagnosticQuestion,
  DiagnosticResult,
  LessonContent,
  Profile,
  Quiz,
  QuizAttempt,
  Roadmap,
  User,
} from "./types";

function emptyUser(callName: string, version: number): User {
  return {
    id: newId("user"),
    callName: callName || "دوست عزیز",
    createdAt: new Date().toISOString(),
    onboardingVersion: version,
    onboardingAnswers: {},
    progress: { completedLessons: [], completedStages: [], xp: 0 },
    streak: { count: 0, lastActiveDay: null },
    quizHistory: [],
    lessonCache: {},
  };
}

export async function createUser(
  answers: Record<string, string>,
  version: number,
): Promise<User> {
  const callName = (answers.callName || "").trim() || "دوست عزیز";
  const user = emptyUser(callName, version);
  user.onboardingAnswers = answers;
  return mutate((db) => {
    db.users.push(user);
    return user;
  });
}

export async function getUser(id: string): Promise<User | undefined> {
  const db = await getDB();
  return db.users.find((u) => u.id === id);
}

function formatOnboarding(user: User, db: Awaited<ReturnType<typeof getDB>>): string {
  const set = db.onboardingQuestionSets.find(
    (s) => s.version === user.onboardingVersion,
  );
  const lines: string[] = [];
  if (set) {
    for (const q of set.questions) {
      const ans = user.onboardingAnswers[q.key];
      if (ans) lines.push(`- ${q.label}\n  پاسخ: ${ans}`);
    }
  } else {
    for (const [k, v] of Object.entries(user.onboardingAnswers)) {
      lines.push(`- ${k}: ${v}`);
    }
  }
  return lines.join("\n");
}

function formatDiagnostic(d?: DiagnosticResult): string {
  if (!d) return "آزمون تشخیصی انجام نشده است.";
  const lines = Object.entries(d.scoreByTopic).map(
    ([topic, s]) => `- ${topic}: ${s.correct} از ${s.total} درست`,
  );
  return lines.join("\n") || "نتیجه‌ای ثبت نشده است.";
}

function formatProfile(p?: Profile): string {
  if (!p) return "پروفایلی موجود نیست.";
  return [
    `سطح کلی: ${p.level}`,
    `تگ‌ها: ${p.tags.join("، ")}`,
    `نقاط قوت: ${p.strengths.join("، ")}`,
    `نقاط ضعف: ${p.weaknesses.join("، ")}`,
    `خلاصه: ${p.summary}`,
    p.topicLevels
      ? `سطح موضوعی: ${Object.entries(p.topicLevels)
          .map(([k, v]) => `${k}=${v}`)
          .join("، ")}`
      : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateDiagnostic(
  userId: string,
): Promise<DiagnosticQuestion[]> {
  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("کاربر یافت نشد.");

  const prompt = renderTemplate(db.config.prompts.diagnostic, {
    onboarding: formatOnboarding(user, db),
    topics: db.config.topics.join("، "),
  });

  const result = await callJson<{ questions: Omit<DiagnosticQuestion, "id">[] }>(
    [{ role: "user", content: prompt }],
    { temperature: 0.6, maxTokens: 2048 },
  );

  return (result.questions || []).map((q) => ({
    id: newId("dq"),
    topic: q.topic,
    difficulty: q.difficulty,
    question: q.question,
    options: q.options,
    correctIndex: Number(q.correctIndex) || 0,
  }));
}

export async function completeDiagnostic(
  userId: string,
  diagnostic: DiagnosticResult,
): Promise<User> {
  // 1) Save diagnostic, 2) generate profile (tags), 3) generate roadmap.
  await mutate((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (user) user.diagnostic = diagnostic;
  });

  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("کاربر یافت نشد.");

  // Request 1: build tags + profile.
  const profilePrompt = renderTemplate(db.config.prompts.profile, {
    onboarding: formatOnboarding(user, db),
    diagnostic: formatDiagnostic(diagnostic),
  });
  const profileRaw = await callJson<{
    tags: string[];
    strengths: string[];
    weaknesses: string[];
    summary: string;
    level: string;
    topicLevels?: Record<string, string>;
  }>([{ role: "user", content: profilePrompt }], {
    temperature: 0.4,
    maxTokens: 1500,
  });

  const profile: Profile = {
    version: 1,
    tags: profileRaw.tags || [],
    strengths: profileRaw.strengths || [],
    weaknesses: profileRaw.weaknesses || [],
    summary: profileRaw.summary || "",
    level: profileRaw.level || "مبتدی",
    topicLevels: profileRaw.topicLevels || {},
    updatedAt: new Date().toISOString(),
  };

  // Request 2: build personalized roadmap.
  const roadmapPrompt = renderTemplate(db.config.prompts.roadmap, {
    profile: formatProfile(profile),
    callName: user.callName,
    topics: db.config.topics.join("، "),
  });
  const roadmapRaw = await callJson<{
    goal: string;
    stages: {
      title: string;
      topic: string;
      level: string;
      summary: string;
      objectives: string[];
      lessons: { title: string; summary: string }[];
    }[];
  }>([{ role: "user", content: roadmapPrompt }], {
    temperature: 0.5,
    maxTokens: 3000,
  });

  const roadmap: Roadmap = {
    createdAt: new Date().toISOString(),
    goal: roadmapRaw.goal || "",
    stages: (roadmapRaw.stages || []).map((s, i) => ({
      id: newId("stage"),
      order: i + 1,
      title: s.title,
      topic: s.topic,
      level: s.level,
      summary: s.summary,
      objectives: s.objectives || [],
      lessons: (s.lessons || []).map((l) => ({
        id: newId("lesson"),
        title: l.title,
        summary: l.summary,
      })),
    })),
  };

  return mutate((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (!u) throw new Error("کاربر یافت نشد.");
    u.profile = profile;
    u.roadmap = roadmap;
    touchStreak(u);
    return u;
  });
}

function touchStreak(user: User): void {
  const today = todayStr();
  const last = user.streak.lastActiveDay;
  if (last === today) return;
  if (last && dayDiff(last, today) === 1) {
    user.streak.count += 1;
  } else {
    user.streak.count = 1;
  }
  user.streak.lastActiveDay = today;
}

function findStageLesson(user: User, stageId: string, lessonId: string) {
  const stage = user.roadmap?.stages.find((s) => s.id === stageId);
  const lesson = stage?.lessons.find((l) => l.id === lessonId);
  return { stage, lesson };
}

export async function getOrGenerateLesson(
  userId: string,
  stageId: string,
  lessonId: string,
): Promise<LessonContent> {
  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("کاربر یافت نشد.");
  if (user.lessonCache[lessonId]) return user.lessonCache[lessonId];

  const { stage, lesson } = findStageLesson(user, stageId, lessonId);
  if (!stage || !lesson) throw new Error("درس یافت نشد.");

  const prompt = renderTemplate(db.config.prompts.lesson, {
    profile: formatProfile(user.profile),
    callName: user.callName,
    stageTitle: stage.title,
    lessonTitle: lesson.title,
    objectives: stage.objectives.join("، "),
  });

  const content = await callJson<LessonContent>(
    [{ role: "user", content: prompt }],
    { temperature: 0.5, maxTokens: 3000 },
  );
  content.title = content.title || lesson.title;
  content.blocks = content.blocks || [];

  await mutate((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (u) u.lessonCache[lessonId] = content;
  });
  return content;
}

export async function generateQuiz(
  userId: string,
  stageId: string,
  lessonId: string,
): Promise<Quiz> {
  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("کاربر یافت نشد.");
  const { stage, lesson } = findStageLesson(user, stageId, lessonId);
  if (!stage || !lesson) throw new Error("درس یافت نشد.");

  const prompt = renderTemplate(db.config.prompts.quiz, {
    profile: formatProfile(user.profile),
    callName: user.callName,
    stageTitle: stage.title,
    lessonTitle: lesson.title,
    lessonSummary: lesson.summary,
  });

  const raw = await callJson<{
    questions: {
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];
  }>([{ role: "user", content: prompt }], { temperature: 0.6, maxTokens: 2000 });

  return {
    lessonId,
    questions: (raw.questions || []).map((q) => ({
      id: newId("qz"),
      question: q.question,
      options: q.options,
      correctIndex: Number(q.correctIndex) || 0,
      explanation: q.explanation || "",
    })),
  };
}

export async function submitQuiz(
  userId: string,
  attempt: QuizAttempt,
): Promise<{ user: User; profileUpdated: boolean }> {
  // Save attempt + progress + streak first.
  await mutate((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (!u) throw new Error("کاربر یافت نشد.");
    u.quizHistory.push(attempt);
    if (!u.progress.completedLessons.includes(attempt.lessonId)) {
      u.progress.completedLessons.push(attempt.lessonId);
      u.progress.xp += Math.round(attempt.score * 50) + 10;
    }
    // Mark stage complete if all its lessons are done.
    const stage = u.roadmap?.stages.find((s) => s.id === attempt.stageId);
    if (
      stage &&
      stage.lessons.every((l) => u.progress.completedLessons.includes(l.id)) &&
      !u.progress.completedStages.includes(stage.id)
    ) {
      u.progress.completedStages.push(stage.id);
      u.progress.xp += 50;
    }
    touchStreak(u);
  });

  // Update profile based on quiz performance (request to AI).
  let profileUpdated = false;
  try {
    const db = await getDB();
    const user = db.users.find((u) => u.id === userId);
    if (user && user.profile) {
      const quizResults = attempt.details
        .map(
          (d, i) =>
            `سؤال ${i + 1}: ${d.question}\nپاسخ کاربر: ${
              d.options[d.selectedIndex] ?? "—"
            }\nپاسخ درست: ${d.options[d.correctIndex] ?? "—"}\nوضعیت: ${
              d.selectedIndex === d.correctIndex ? "درست" : "غلط"
            }`,
        )
        .join("\n\n");

      const prompt = renderTemplate(db.config.prompts.quizReview, {
        profile: formatProfile(user.profile),
        quizResults,
      });

      const updated = await callJson<{
        tags: string[];
        strengths: string[];
        weaknesses: string[];
        summary: string;
        level: string;
        topicLevels?: Record<string, string>;
      }>([{ role: "user", content: prompt }], {
        temperature: 0.3,
        maxTokens: 1500,
      });

      await mutate((d) => {
        const u = d.users.find((x) => x.id === userId);
        if (u && u.profile) {
          u.profile = {
            version: u.profile.version + 1,
            tags: updated.tags || u.profile.tags,
            strengths: updated.strengths || u.profile.strengths,
            weaknesses: updated.weaknesses || u.profile.weaknesses,
            summary: updated.summary || u.profile.summary,
            level: updated.level || u.profile.level,
            topicLevels: updated.topicLevels || u.profile.topicLevels,
            updatedAt: new Date().toISOString(),
          };
        }
      });
      profileUpdated = true;
    }
  } catch {
    // Non-fatal: keep the previous profile if the review call fails.
    profileUpdated = false;
  }

  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("کاربر یافت نشد.");
  return { user, profileUpdated };
}
