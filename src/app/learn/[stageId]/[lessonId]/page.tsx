"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  generateLesson,
  generateQuiz,
  getUserId,
  pregenerateQuiz,
  submitQuiz,
} from "@/lib/client";
import { useUser } from "@/lib/useUser";
import { isStageLocked } from "@/lib/progress";
import { useSound } from "@/lib/sound";
import type { LessonContent, Quiz, QuizAttempt } from "@/lib/types";
import LessonRenderer from "@/components/LessonRenderer";
import QuizFlow, { type QuizCompleteResult } from "@/components/QuizFlow";
import { AiLoading } from "@/components/AiLoading";
import { BackLink, ErrorBox, Loading, PrimaryButton } from "@/components/ui";

type Phase = "lesson-loading" | "lesson" | "quiz-loading" | "quiz" | "result";

export default function LearnPage() {
  const params = useParams<{ stageId: string; lessonId: string }>();
  const router = useRouter();
  const { user, reload, loading: userLoading } = useUser();
  const { play } = useSound();

  const [phase, setPhase] = useState<Phase>("lesson-loading");
  const [error, setError] = useState<string | null>(null);
  const [lesson, setLesson] = useState<LessonContent | null>(null);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [attempt, setAttempt] = useState<QuizAttempt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const startedLesson = useRef(false);

  useEffect(() => {
    if (user && isStageLocked(user, params.stageId)) {
      router.replace(`/path/${params.stageId}`);
    }
  }, [user, params.stageId, router]);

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
      play("lessonEnter");
      void pregenerateQuiz(userId, params.stageId, params.lessonId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setPhase("lesson");
    }
  }, [params.stageId, params.lessonId, router, play]);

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
      setPhase("quiz");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setPhase("quiz");
    }
  };

  const handleQuizComplete = async (result: QuizCompleteResult) => {
    const userId = getUserId();
    if (!userId || !quiz) return;
    setSubmitting(true);
    const details = result.answers.map((a) => ({
      question: a.question,
      options: a.options,
      correctIndex: a.correctIndex,
      selectedIndex: a.selectedIndex,
      explanation: a.explanation,
    }));
    const correct = details.filter(
      (d) => d.selectedIndex === d.correctIndex,
    ).length;
    const firstTryScore = result.totalQuestions
      ? result.firstTryCorrect / result.totalQuestions
      : 0;
    const built: QuizAttempt = {
      lessonId: params.lessonId,
      stageId: params.stageId,
      takenAt: new Date().toISOString(),
      score: details.length ? correct / details.length : 0,
      firstTryScore,
      details,
    };
    try {
      await submitQuiz(userId, built);
      setAttempt(built);
      setPhase("result");
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
    } finally {
      setSubmitting(false);
    }
  };

  if (phase === "lesson-loading")
    return <AiLoading text="میراث داره میکروکلاس مخصوص تو رو می‌نویسه..." />;
  if (phase === "quiz-loading")
    return <AiLoading text="کوییز بر اساس همین درس داره آماده می‌شه..." />;

  if (error && phase === "lesson" && !lesson)
    return <ErrorBox message={error} onRetry={loadLesson} />;
  if (error && phase === "quiz" && !quiz)
    return <ErrorBox message={error} onRetry={loadQuiz} />;

  if (phase === "lesson" && lesson) {
    return (
      <div className="flex flex-col gap-5 pt-2">
        <BackLink href={`/path/${params.stageId}`} label="بازگشت به سرفصل" />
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
    return (
      <div className="flex flex-col gap-3 pt-2">
        <BackLink href={`/path/${params.stageId}`} label="بازگشت به سرفصل" />
        <h1 className="text-xl font-bold text-ink">کوییز میکروکلاس</h1>
        <QuizFlow
          questions={quiz.questions}
          mode="lesson"
          onComplete={handleQuizComplete}
          submitting={submitting}
        />
      </div>
    );
  }

  if (phase === "result" && attempt) {
    return (
      <Result
        attempt={attempt}
        stageId={params.stageId}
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
  return `/path/${stageId}`;
}

function Result({
  attempt,
  stageId,
  nextHref,
}: {
  attempt: QuizAttempt;
  stageId: string;
  nextHref: string | null;
}) {
  const pct = Math.round((attempt.firstTryScore ?? attempt.score) * 100);
  const encouraging =
    pct >= 80
      ? "عالی بود! داری واقعاً خوب پیش می‌ری."
      : pct >= 50
        ? "خوب بود! هر تلاش تو رو قوی‌تر می‌کنه."
        : "اشکالی نداره — میراث کنارت می‌مونه تا بهتر بشی.";

  return (
    <div className="flex flex-col gap-5 pt-2">
      <div className="glass-strong animate-pop rounded-3xl p-6 text-center">
        <p className="text-4xl">{pct >= 60 ? "🎉" : "💪"}</p>
        <h1 className="mt-2 text-2xl font-bold text-ink">{pct}%</h1>
        <p className="mt-1 text-sm text-muted">امتیاز تلاش اول</p>
        <p className="mt-3 text-sm leading-7 text-ink">{encouraging}</p>
      </div>

      <div className="flex flex-col gap-3">
        {nextHref ? (
          <Link href={nextHref}>
            <PrimaryButton>
              {nextHref.includes("/learn/") ? "درس بعدی" : "آزمون پایان سرفصل"}
            </PrimaryButton>
          </Link>
        ) : null}
        <Link href="/path">
          <PrimaryButton className={nextHref ? "btn-teal" : ""}>
            نقشه راه
          </PrimaryButton>
        </Link>
        <Link
          href={`/path/${stageId}`}
          className="glass rounded-2xl px-5 py-3 text-center text-sm font-semibold text-ink"
        >
          بازگشت به سرفصل
        </Link>
      </div>
    </div>
  );
}
