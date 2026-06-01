"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  generateLesson,
  generateQuiz,
  getUserId,
  submitQuiz,
} from "@/lib/client";
import { useUser } from "@/lib/useUser";
import type { LessonContent, Quiz, QuizAttempt } from "@/lib/types";
import LessonRenderer from "@/components/LessonRenderer";
import {
  AiThinking,
  BackLink,
  ErrorBox,
  Loading,
  PrimaryButton,
} from "@/components/ui";

type Phase = "lesson-loading" | "lesson" | "quiz-loading" | "quiz" | "result";

export default function LearnPage() {
  const params = useParams<{ stageId: string; lessonId: string }>();
  const router = useRouter();
  const { user, reload, loading: userLoading } = useUser();

  const [phase, setPhase] = useState<Phase>("lesson-loading");
  const [error, setError] = useState<string | null>(null);
  const [lesson, setLesson] = useState<LessonContent | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [selections, setSelections] = useState<Record<string, number>>({});
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [profileUpdated, setProfileUpdated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const startedLesson = useRef(false);

  const loadLesson = useCallback(async () => {
    const userId = getUserId();
    if (!userId) {
      router.replace("/onboarding");
      return;
    }
    setPhase("lesson-loading");
    setError(null);
    try {
      const { content } = await generateLesson(
        userId,
        params.stageId,
        params.lessonId,
      );
      setLesson(content);
      setPhase("lesson");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setPhase("lesson");
    }
  }, [params.stageId, params.lessonId, router]);

  useEffect(() => {
    if (startedLesson.current) return;
    startedLesson.current = true;
    loadLesson();
  }, [loadLesson]);

  const loadQuiz = async () => {
    const userId = getUserId();
    if (!userId) return;
    setPhase("quiz-loading");
    setError(null);
    try {
      const { quiz } = await generateQuiz(
        userId,
        params.stageId,
        params.lessonId,
      );
      setQuiz(quiz);
      setSelections({});
      setPhase("quiz");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setPhase("quiz");
    }
  };

  const submit = async () => {
    const userId = getUserId();
    if (!userId || !quiz) return;
    setSubmitting(true);
    const details = quiz.questions.map((q) => ({
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      selectedIndex: selections[q.id] ?? -1,
      explanation: q.explanation,
    }));
    const correct = details.filter(
      (d) => d.selectedIndex === d.correctIndex,
    ).length;
    const built: QuizAttempt = {
      lessonId: params.lessonId,
      stageId: params.stageId,
      takenAt: new Date().toISOString(),
      score: details.length ? correct / details.length : 0,
      details,
    };
    try {
      const res = await submitQuiz(userId, built);
      setAttempt(built);
      setProfileUpdated(res.profileUpdated);
      setPhase("result");
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
    } finally {
      setSubmitting(false);
    }
  };

  // ----- render -----
  if (phase === "lesson-loading")
    return <AiThinking text="در حال نوشتن میکروکلاس مخصوص تو..." />;
  if (phase === "quiz-loading")
    return <AiThinking text="در حال ساختن کوییز بر اساس همین درس..." />;

  if (error && phase === "lesson" && !lesson)
    return <ErrorBox message={error} onRetry={loadLesson} />;
  if (error && phase === "quiz" && !quiz)
    return <ErrorBox message={error} onRetry={loadQuiz} />;

  if (phase === "lesson" && lesson) {
    return (
      <div className="flex flex-col gap-5 pt-2">
        <BackLink href={`/path/${params.stageId}`} label="بازگشت به مرحله" />
        <header className="glass-strong animate-in rounded-3xl p-5">
          <p className="text-xs text-honey-600">میکروکلاس</p>
          <h1 className="mt-1 text-xl font-bold text-ink">{lesson.title}</h1>
          {lesson.estimatedMinutes ? (
            <p className="mt-1 text-xs text-muted">
              ⏱ حدود {lesson.estimatedMinutes} دقیقه
            </p>
          ) : null}
        </header>

        <div className="glass animate-in rounded-3xl p-5">
          <LessonRenderer content={lesson} />
        </div>

        <PrimaryButton onClick={loadQuiz}>یاد گرفتم، بریم کوییز</PrimaryButton>
      </div>
    );
  }

  if (phase === "quiz" && quiz) {
    const allAnswered = quiz.questions.every((q) => q.id in selections);
    return (
      <div className="flex flex-col gap-5 pt-2">
        <BackLink href={`/path/${params.stageId}`} label="بازگشت به مرحله" />
        <h1 className="text-xl font-bold text-ink">کوییز</h1>
        <p className="-mt-3 text-sm text-muted">
          به سؤال‌ها جواب بده تا ببینیم چقدر یاد گرفتی.
        </p>

        {quiz.questions.map((q, qi) => (
          <div key={q.id} className="glass animate-in rounded-3xl p-5">
            <p className="mb-1 text-xs font-semibold text-honey-600">
              سؤال {qi + 1}
            </p>
            <h3 className="font-bold leading-8 text-ink">{q.question}</h3>
            <div className="mt-4 flex flex-col gap-2.5">
              {q.options.map((opt, oi) => {
                const active = selections[q.id] === oi;
                return (
                  <button
                    key={oi}
                    onClick={() =>
                      setSelections((s) => ({ ...s, [q.id]: oi }))
                    }
                    className={`flex items-center gap-3 rounded-2xl border p-3.5 text-right text-sm transition ${
                      active
                        ? "border-honey bg-honey/15 font-semibold text-ink"
                        : "border-teal/30 bg-white/50 text-ink"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                        active ? "btn-primary" : "bg-teal/20 text-teal-600"
                      }`}
                    >
                      {oi + 1}
                    </span>
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {error && <p className="text-center text-sm text-honey-600">{error}</p>}
        <PrimaryButton onClick={submit} disabled={!allAnswered || submitting}>
          {submitting ? "در حال بررسی..." : "ثبت پاسخ‌ها"}
        </PrimaryButton>
      </div>
    );
  }

  if (phase === "result" && attempt) {
    return (
      <Result
        attempt={attempt}
        profileUpdated={profileUpdated}
        stageId={params.stageId}
        lessonId={params.lessonId}
        nextHref={nextLessonHref(user, params.stageId, params.lessonId)}
      />
    );
  }

  if (userLoading) return <Loading />;
  return <Loading />;
}

function nextLessonHref(
  user: ReturnType<typeof useUser>["user"],
  stageId: string,
  lessonId: string,
): string | null {
  if (!user?.roadmap) return null;
  const stages = user.roadmap.stages;
  const si = stages.findIndex((s) => s.id === stageId);
  if (si === -1) return null;
  const stage = stages[si];
  const li = stage.lessons.findIndex((l) => l.id === lessonId);
  if (li !== -1 && li + 1 < stage.lessons.length) {
    return `/learn/${stage.id}/${stage.lessons[li + 1].id}`;
  }
  const nextStage = stages[si + 1];
  if (nextStage && nextStage.lessons[0]) {
    return `/learn/${nextStage.id}/${nextStage.lessons[0].id}`;
  }
  return null;
}

function Result({
  attempt,
  profileUpdated,
  stageId,
  nextHref,
}: {
  attempt: QuizAttempt;
  profileUpdated: boolean;
  stageId: string;
  lessonId: string;
  nextHref: string | null;
}) {
  const pct = Math.round(attempt.score * 100);
  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="glass-strong animate-pop rounded-3xl p-6 text-center">
        <p className="text-4xl">{pct >= 60 ? "🎉" : "💪"}</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">{pct}%</h1>
        <p className="mt-1 text-sm text-muted">
          {attempt.details.filter((d) => d.selectedIndex === d.correctIndex).length}{" "}
          از {attempt.details.length} درست
        </p>
        {profileUpdated && (
          <p className="mt-3 inline-block rounded-full bg-teal/15 px-3 py-1 text-xs text-teal-600">
            پروفایلت بر اساس این کوییز به‌روز شد ✨
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {attempt.details.map((d, i) => {
          const correct = d.selectedIndex === d.correctIndex;
          return (
            <div key={i} className="glass animate-in rounded-3xl p-5">
              <div className="flex items-start gap-2">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    correct ? "btn-teal" : "bg-honey/20 text-honey-600"
                  }`}
                >
                  {correct ? "✓" : "✕"}
                </span>
                <h3 className="font-semibold leading-7 text-ink">{d.question}</h3>
              </div>
              <div className="mt-3 flex flex-col gap-1.5 text-sm">
                {!correct && d.selectedIndex >= 0 && (
                  <p className="text-honey-600">
                    پاسخ تو: {d.options[d.selectedIndex]}
                  </p>
                )}
                <p className="text-teal-600">
                  پاسخ درست: {d.options[d.correctIndex]}
                </p>
              </div>
              {d.explanation && (
                <p className="mt-3 rounded-2xl bg-teal/10 p-3 text-xs leading-6 text-ink">
                  چرا؟ {d.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-col gap-3">
        {nextHref ? (
          <Link href={nextHref}>
            <PrimaryButton>درس بعدی</PrimaryButton>
          </Link>
        ) : (
          <Link href="/profile">
            <PrimaryButton>دیدن پروفایل و گواهینامه</PrimaryButton>
          </Link>
        )}
        <Link
          href={`/path/${stageId}`}
          className="glass rounded-2xl px-5 py-3 text-center text-sm font-semibold text-ink"
        >
          بازگشت به مرحله
        </Link>
      </div>
    </div>
  );
}
