import type { RoadmapStage, User } from "./types";

const PASS_THRESHOLD = 7;
const MAX_DAILY_EXAMS = 2;

/** First stage is always unlocked; others need previous stage exam passed. */
export function isStageUnlocked(user: User, stageId: string): boolean {
  const stages = user.roadmap?.stages ?? [];
  const idx = stages.findIndex((s) => s.id === stageId);
  if (idx === -1) return false;
  if (idx === 0) return true;
  const prev = stages[idx - 1];
  return user.progress.passedStageExams.includes(prev.id);
}

export function isStageLocked(user: User, stageId: string): boolean {
  return !isStageUnlocked(user, stageId);
}

export function allLessonsDone(user: User, stage: RoadmapStage): boolean {
  const done = new Set(user.progress.completedLessons);
  return stage.lessons.length > 0 && stage.lessons.every((l) => done.has(l.id));
}

export function canTakeStageExam(user: User, stageId: string): boolean {
  const stage = user.roadmap?.stages.find((s) => s.id === stageId);
  if (!stage || !isStageUnlocked(user, stageId)) return false;
  if (user.progress.passedStageExams.includes(stageId)) return false;
  if (!allLessonsDone(user, stage)) return false;
  return remainingExamAttemptsToday(user, stageId) > 0;
}

export function remainingExamAttemptsToday(user: User, stageId: string): number {
  const today = new Date().toISOString().slice(0, 10);
  const used = user.progress.stageExamDailyCount?.[stageId]?.[today] ?? 0;
  return Math.max(0, MAX_DAILY_EXAMS - used);
}

export function stageExamPassed(score: number, total: number): boolean {
  const correct = Math.round(score * total);
  return correct >= PASS_THRESHOLD;
}

export function getFirstIncompleteLesson(
  user: User,
): { stageId: string; lessonId: string; title: string } | null {
  if (!user.roadmap) return null;
  for (const stage of user.roadmap.stages) {
    if (isStageLocked(user, stage.id)) continue;
    const lesson = stage.lessons.find(
      (l) => !user.progress.completedLessons.includes(l.id),
    );
    if (lesson) {
      return { stageId: stage.id, lessonId: lesson.id, title: lesson.title };
    }
  }
  return null;
}

export function getNextStageNeedingExam(user: User): RoadmapStage | null {
  if (!user.roadmap) return null;
  for (const stage of user.roadmap.stages) {
    if (!isStageUnlocked(user, stage.id)) continue;
    if (user.progress.passedStageExams.includes(stage.id)) continue;
    if (allLessonsDone(user, stage)) return stage;
  }
  return null;
}

export function getLessonLockReason(): string {
  return "اول میکروکلاس قبلی رو کامل کن — میراث قدم‌به‌قدم با تو جلو میاد!";
}

export function getStageLockReason(): string {
  return "برای باز شدن این سرفصل، آزمون پایان سرفصل قبل رو با حداقل ۷۰٪ قبول کن. تو می‌تونی!";
}

export { PASS_THRESHOLD, MAX_DAILY_EXAMS };
