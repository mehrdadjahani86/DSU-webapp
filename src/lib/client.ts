import type {
  DiagnosticQuestion,
  DiagnosticResult,
  LessonContent,
  OnboardingQuestion,
  Quiz,
  QuizAttempt,
  User,
} from "./types";
import {
  readStoredUserId,
  writeStoredUserId,
  clearStoredUserId,
} from "./identity";

/** Read stored user id — migrates from old dsu_user_id key transparently. */
export function getUserId(): string | null {
  return readStoredUserId();
}

export function setUserId(id: string): void {
  writeStoredUserId(id);
}

export function clearUserId(): void {
  clearStoredUserId();
}

async function jsonFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || "خطا در ارتباط با سرور");
  }
  return data as T;
}

export function getOnboardingQuestions() {
  return jsonFetch<{ version: number; questions: OnboardingQuestion[] }>(
    "/api/onboarding",
  );
}

export function createUser(answers: Record<string, string>, version: number) {
  return jsonFetch<{ user: User }>("/api/onboarding", {
    method: "POST",
    body: JSON.stringify({ answers, version }),
  });
}

export function fetchUser(id: string) {
  return jsonFetch<{ user: User }>(`/api/user/${id}`);
}

export function generateDiagnostic(userId: string) {
  return jsonFetch<{ questions: DiagnosticQuestion[] }>("/api/diagnostic", {
    method: "POST",
    body: JSON.stringify({ userId }),
  });
}

export function completeDiagnostic(userId: string, diagnostic: DiagnosticResult) {
  return jsonFetch<{ user: User }>("/api/diagnostic/complete", {
    method: "POST",
    body: JSON.stringify({ userId, diagnostic }),
  });
}

export function generateLesson(
  userId: string,
  stageId: string,
  lessonId: string,
) {
  return jsonFetch<{ content: LessonContent }>("/api/lesson", {
    method: "POST",
    body: JSON.stringify({ userId, stageId, lessonId }),
  });
}

export function generateQuiz(userId: string, stageId: string, lessonId: string) {
  return jsonFetch<{ quiz: Quiz }>("/api/quiz", {
    method: "POST",
    body: JSON.stringify({ userId, stageId, lessonId }),
  });
}

export function submitQuiz(userId: string, attempt: QuizAttempt) {
  return jsonFetch<{ user: User }>("/api/quiz/submit", {
    method: "POST",
    body: JSON.stringify({ userId, attempt }),
  });
}

export function ackNotifications(userId: string, ids: string[]) {
  return jsonFetch<{ ok: boolean }>("/api/notifications/ack", {
    method: "POST",
    body: JSON.stringify({ userId, ids }),
  });
}

export function pregenerateQuiz(
  userId: string,
  stageId: string,
  lessonId: string,
) {
  return jsonFetch<{ ok: boolean }>("/api/quiz/pregen", {
    method: "POST",
    body: JSON.stringify({ userId, stageId, lessonId }),
  });
}

export function triggerRoadmapBuild(userId: string) {
  return jsonFetch<{ ok: boolean; status: string }>("/api/roadmap/build", {
    method: "POST",
    body: JSON.stringify({ userId }),
  });
}

export function getCourses() {
  return jsonFetch<{ courses: import("./types").CourseTopic[] }>("/api/courses");
}

export function selectCourse(
  userId: string,
  topicId: string,
  certificateId: string,
) {
  return jsonFetch<{ user: User }>("/api/courses", {
    method: "POST",
    body: JSON.stringify({ userId, topicId, certificateId }),
  });
}

export function generateStageExam(userId: string, stageId: string) {
  return jsonFetch<{ quiz: Quiz }>("/api/stage-exam", {
    method: "POST",
    body: JSON.stringify({ userId, stageId }),
  });
}

export function submitStageExam(userId: string, attempt: import("./types").StageExamAttempt) {
  return jsonFetch<{ user: User }>("/api/stage-exam", {
    method: "POST",
    body: JSON.stringify({ userId, stageId: attempt.stageId, action: "submit", attempt }),
  });
}
