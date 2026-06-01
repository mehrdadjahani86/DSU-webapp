import type {
  DiagnosticQuestion,
  DiagnosticResult,
  LessonContent,
  OnboardingQuestion,
  Quiz,
  QuizAttempt,
  User,
} from "./types";

const USER_KEY = "dsu_user_id";

export function getUserId(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(USER_KEY);
}

export function setUserId(id: string): void {
  window.localStorage.setItem(USER_KEY, id);
}

export function clearUserId(): void {
  window.localStorage.removeItem(USER_KEY);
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
  return jsonFetch<{ user: User; profileUpdated: boolean }>("/api/quiz/submit", {
    method: "POST",
    body: JSON.stringify({ userId, attempt }),
  });
}
