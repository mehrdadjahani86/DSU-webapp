import { getDB, mutate } from "./db";
import { getStore } from "./store";
import { sharedLessonCacheKey } from "./store/shared-cache";
import { callJson, renderTemplate } from "./ai";
import { findCertificate, formatCertificateSyllabus } from "./courses";
import { pushNotification, runBackgroundJob } from "./jobs";
import { stageExamPassed } from "./progress";
import { newId, todayStr, dayDiff } from "./util";
import type {
  DiagnosticQuestion,
  DiagnosticResult,
  LessonContent,
  Profile,
  Quiz,
  QuizAttempt,
  Roadmap,
  StageExamAttempt,
  User,
  WrongAnswerRecord,
} from "./types";

function emptyUser(callName: string, version: number): User {
  return {
    id: newId("user"),
    callName: callName || "دوست عزیز",
    createdAt: new Date().toISOString(),
    onboardingVersion: version,
    onboardingAnswers: {},
    progress: {
      completedLessons: [],
      completedStages: [],
      passedStageExams: [],
      stageExamDailyCount: {},
      xp: 0,
    },
    streak: { count: 0, lastActiveDay: null },
    quizHistory: [],
    stageExamHistory: [],
    wrongAnswers: [],
    lessonCache: {},
    quizCache: {},
    roadmapStatus: "idle",
    pendingNotifications: [],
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

export async function selectCertificate(
  userId: string,
  topicId: string,
  certificateId: string,
): Promise<User> {
  const db = await getDB();
  const found = findCertificate(db.courses, certificateId);
  if (!found || found.topic.id !== topicId) {
    throw new Error("سرتیفیکیت یافت نشد.");
  }
  return mutate((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (!u) throw new Error("کاربر یافت نشد.");
    u.selectedTopicId = topicId;
    u.selectedCertificateId = certificateId;
    return u;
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

function formatPastMistakes(wrong: WrongAnswerRecord[]): string {
  if (!wrong.length) return "اشتباه قبلی ثبت نشده.";
  return wrong
    .slice(-10)
    .map(
      (w, i) =>
        `${i + 1}. ${w.question}\n   پاسخ درست: ${w.options[w.correctIndex]}`,
    )
    .join("\n");
}

export async function generateDiagnostic(
  userId: string,
): Promise<DiagnosticQuestion[]> {
  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("کاربر یافت نشد.");
  if (!user.selectedCertificateId) {
    throw new Error("ابتدا سرتیفیکیت را انتخاب کنید.");
  }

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
  const user = await mutate((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (!u) throw new Error("کاربر یافت نشد.");
    u.diagnostic = diagnostic;
    u.roadmapStatus = "building";
    touchStreak(u);
    return u;
  });

  runBackgroundJob("roadmap-build", () => buildRoadmapForUser(userId));
  return user;
}

export async function buildRoadmapForUser(userId: string): Promise<void> {
  try {
    const db = await getDB();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw new Error("کاربر یافت نشد.");
    if (!user.selectedCertificateId) {
      throw new Error("سرتیفیکیت انتخاب نشده.");
    }
    if (!user.diagnostic) throw new Error("آزمون تشخیصی ثبت نشده.");

    const certInfo = findCertificate(db.courses, user.selectedCertificateId);
    if (!certInfo) throw new Error("سرتیفیکیت یافت نشد.");

    const diagnostic = user.diagnostic;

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

    const roadmapPrompt = renderTemplate(db.config.prompts.roadmap, {
      profile: formatProfile(profile),
      callName: user.callName,
      certificateTitle: certInfo.certificate.title,
      syllabus: formatCertificateSyllabus(certInfo.certificate),
    });
    const roadmapRaw = await callJson<{
      goal: string;
      stages: {
        chapterId?: string;
        title: string;
        topic: string;
        level: string;
        summary: string;
        objectives: string[];
        lessons: { title: string; summary: string }[];
      }[];
    }>([{ role: "user", content: roadmapPrompt }], {
      temperature: 0.5,
      maxTokens: 8000,
    });

    const roadmap: Roadmap = {
      createdAt: new Date().toISOString(),
      goal: roadmapRaw.goal || "",
      stages: (roadmapRaw.stages || []).map((s, i) => ({
        id: newId("stage"),
        order: i + 1,
        chapterId: s.chapterId,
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

    await mutate((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (!u) throw new Error("کاربر یافت نشد.");
      u.profile = profile;
      u.roadmap = roadmap;
      u.roadmapStatus = "ready";
      touchStreak(u);
    });

    const firstStage = roadmap.stages[0];
    const firstLesson = firstStage?.lessons[0];
    if (firstStage && firstLesson) {
      try {
        await getOrGenerateLesson(userId, firstStage.id, firstLesson.id);
      } catch {
        /* non-fatal */
      }
    }

    await pushNotification(
      userId,
      "مسیر یادگیری اختصاصیت آماده شد! بزن بریم 🎯",
    );
  } catch {
    await mutate((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (u) u.roadmapStatus = "error";
    });
    await pushNotification(
      userId,
      "متأسفانه ساخت مسیر با مشکل مواجه شد. از صفحه مسیر دوباره تلاش کن.",
    );
  }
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
  const store = getStore();
  const user = await store.getUser(userId);
  if (!user) throw new Error("کاربر یافت نشد.");

  // 1. Per-user legacy cache (fast path for existing users).
  if (user.lessonCache[lessonId]) return user.lessonCache[lessonId];

  const { stage, lesson } = findStageLesson(user, stageId, lessonId);
  if (!stage || !lesson) throw new Error("درس یافت نشد.");

  // 2. Shared cache keyed by certificate + lesson title (saves AI calls across users).
  const certId = user.selectedCertificateId ?? "";
  const cacheKey = sharedLessonCacheKey(certId, lesson.title);
  const shared = await store.getSharedLesson(cacheKey);
  if (shared) {
    // Backfill per-user cache so next read is instant.
    user.lessonCache[lessonId] = shared;
    await store.saveUser(user);
    return shared;
  }

  // 3. Generate via AI.
  const config = await store.getConfig();
  const prompt = renderTemplate(config.prompts.lesson, {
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

  // Persist to both shared cache and per-user cache.
  await Promise.all([
    store.setSharedLesson(cacheKey, certId, lesson.title, content),
    store.saveUser({ ...user, lessonCache: { ...user.lessonCache, [lessonId]: content } }),
  ]);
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

  if (user.quizCache?.[lessonId]) {
    return user.quizCache[lessonId];
  }

  const { stage, lesson } = findStageLesson(user, stageId, lessonId);
  if (!stage || !lesson) throw new Error("درس یافت نشد.");

  const prompt = renderTemplate(db.config.prompts.quiz, {
    profile: formatProfile(user.profile),
    callName: user.callName,
    stageTitle: stage.title,
    lessonTitle: lesson.title,
    lessonSummary: lesson.summary,
    pastMistakes: formatPastMistakes(user.wrongAnswers),
  });

  const raw = await callJson<{
    questions: {
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];
  }>([{ role: "user", content: prompt }], { temperature: 0.6, maxTokens: 2500 });

  const questions = (raw.questions || []).slice(0, 5).map((q) => ({
    id: newId("qz"),
    question: q.question,
    options: q.options,
    correctIndex: Number(q.correctIndex) || 0,
    explanation: q.explanation || "",
  }));

  while (questions.length < 5) {
    questions.push({
      id: newId("qz"),
      question: `سؤال ${questions.length + 1} درباره ${lesson.title}`,
      options: ["گزینه ۱", "گزینه ۲", "گزینه ۳", "گزینه ۴"],
      correctIndex: 0,
      explanation: "",
    });
  }

  const quiz: Quiz = { lessonId, questions };

  await mutate((d) => {
    const u = d.users.find((x) => x.id === userId);
    if (!u) return;
    if (!u.quizCache) u.quizCache = {};
    u.quizCache[lessonId] = quiz;
  });

  return quiz;
}

/** Background pre-generation — skips if already cached. */
export async function pregenerateQuiz(
  userId: string,
  stageId: string,
  lessonId: string,
): Promise<void> {
  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user || user.quizCache?.[lessonId]) return;
  try {
    await generateQuiz(userId, stageId, lessonId);
  } catch {
    /* non-fatal */
  }
}

export async function reviewQuizProfile(
  userId: string,
  attempt: QuizAttempt,
): Promise<void> {
  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user?.profile) return;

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
    if (u?.profile) {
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
}

export async function submitQuiz(
  userId: string,
  attempt: QuizAttempt,
): Promise<{ user: User }> {
  await mutate((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (!u) throw new Error("کاربر یافت نشد.");
    u.quizHistory.push(attempt);

    for (const d of attempt.details) {
      if (d.selectedIndex !== d.correctIndex) {
        u.wrongAnswers.push({
          question: d.question,
          options: d.options,
          correctIndex: d.correctIndex,
          explanation: d.explanation,
          fromLessonId: attempt.lessonId,
        });
      }
    }
    if (u.wrongAnswers.length > 30) {
      u.wrongAnswers = u.wrongAnswers.slice(-30);
    }

    if (!u.progress.completedLessons.includes(attempt.lessonId)) {
      u.progress.completedLessons.push(attempt.lessonId);
      u.progress.xp += Math.round(attempt.score * 50) + 10;
    }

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

  runBackgroundJob("quiz-review", () => reviewQuizProfile(userId, attempt));

  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("کاربر یافت نشد.");
  return { user };
}

export async function generateStageExam(
  userId: string,
  stageId: string,
): Promise<Quiz> {
  const db = await getDB();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("کاربر یافت نشد.");
  const stage = user.roadmap?.stages.find((s) => s.id === stageId);
  if (!stage) throw new Error("سرفصل یافت نشد.");

  const lessonsList = stage.lessons
    .map((l, i) => `${i + 1}. ${l.title}: ${l.summary}`)
    .join("\n");

  const prompt = renderTemplate(db.config.prompts.stageExam, {
    profile: formatProfile(user.profile),
    callName: user.callName,
    stageTitle: stage.title,
    stageSummary: stage.summary,
    objectives: stage.objectives.join("، "),
    lessonsList,
  });

  const raw = await callJson<{
    questions: {
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }[];
  }>([{ role: "user", content: prompt }], { temperature: 0.5, maxTokens: 4000 });

  const questions = (raw.questions || []).slice(0, 10).map((q) => ({
    id: newId("se"),
    question: q.question,
    options: q.options,
    correctIndex: Number(q.correctIndex) || 0,
    explanation: q.explanation || "",
  }));

  while (questions.length < 10) {
    questions.push({
      id: newId("se"),
      question: `سؤال ${questions.length + 1} از ${stage.title}`,
      options: ["گزینه ۱", "گزینه ۲", "گزینه ۳", "گزینه ۴"],
      correctIndex: 0,
      explanation: "",
    });
  }

  return { lessonId: stageId, questions };
}

export async function submitStageExam(
  userId: string,
  attempt: StageExamAttempt,
): Promise<User> {
  const today = todayStr();
  const passed = stageExamPassed(attempt.score, attempt.details.length);

  return mutate((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (!u) throw new Error("کاربر یافت نشد.");

    if (!u.progress.stageExamDailyCount) u.progress.stageExamDailyCount = {};
    const dayMap = (u.progress.stageExamDailyCount[attempt.stageId] ||= {});
    dayMap[today] = (dayMap[today] ?? 0) + 1;

    u.stageExamHistory.push({ ...attempt, passed });
    if (passed && !u.progress.passedStageExams.includes(attempt.stageId)) {
      u.progress.passedStageExams.push(attempt.stageId);
      u.progress.xp += 100;
    }
    touchStreak(u);
    return u;
  });
}
