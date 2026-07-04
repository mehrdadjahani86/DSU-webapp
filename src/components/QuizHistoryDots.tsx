"use client";

import type { QuizAttempt } from "@/lib/types";

function dotColor(score: number): string {
  if (score >= 0.8) return "bg-teal-500";
  if (score >= 0.5) return "bg-honey";
  return "bg-red-400";
}

function attemptScore(a: QuizAttempt): number {
  return a.firstTryScore ?? a.score;
}

export function isGoldenLesson(
  history: QuizAttempt[],
  lessonId: string,
): boolean {
  const perfect = history.filter(
    (a) => a.lessonId === lessonId && attemptScore(a) >= 1,
  );
  return perfect.length >= 3;
}

export default function QuizHistoryDots({
  history,
  lessonId,
}: {
  history: QuizAttempt[];
  lessonId: string;
}) {
  const attempts = history
    .filter((a) => a.lessonId === lessonId)
    .slice(-3);

  if (!attempts.length) return null;

  return (
    <div className="mt-1.5 flex items-center gap-1" aria-label="تاریخچه کوییز">
      {attempts.map((a, i) => {
        const pct = Math.round(attemptScore(a) * 100);
        return (
          <span
            key={`${a.takenAt}-${i}`}
            title={`${pct}%`}
            className={`inline-block h-2.5 w-2.5 rounded-full ${dotColor(attemptScore(a))}`}
          />
        );
      })}
    </div>
  );
}
