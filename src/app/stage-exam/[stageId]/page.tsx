"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  generateStageExam,
  getUserId,
  submitStageExam,
} from "@/lib/client";
import { useUser } from "@/lib/useUser";
import {
  canTakeStageExam,
  isStageLocked,
  PASS_THRESHOLD,
  remainingExamAttemptsToday,
} from "@/lib/progress";
import type { Quiz, StageExamAttempt } from "@/lib/types";
import QuizFlow, { type QuizCompleteResult } from "@/components/QuizFlow";
import { AiLoading } from "@/components/AiLoading";
import { BackLink, ErrorBox, Loading, PrimaryButton } from "@/components/ui";

type Phase = "intro" | "loading" | "exam" | "result";

export default function StageExamPage() {
  const params = useParams<{ stageId: string }>();
  const router = useRouter();
  const { user, reload, loading: userLoading } = useUser();

  const [phase, setPhase] = useState<Phase>("intro");
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [result, setResult] = useState<StageExamAttempt | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const started = useRef(false);

  const stage = user?.roadmap?.stages.find((s) => s.id === params.stageId);

  useEffect(() => {
    if (user && (isStageLocked(user, params.stageId) || !stage)) {
      router.replace("/path");
    }
  }, [user, params.stageId, stage, router]);

  const startExam = useCallback(async () => {
    const userId = getUserId();
    if (!userId || !user) return;
    if (!canTakeStageExam(user, params.stageId)) {
      setError("امروز دیگر نمی‌توانی این آزمون را بدهی یا هنوز همه درس‌ها تمام نشده.");
      return;
    }
    setPhase("loading");
    setError(null);
    try {
      const { quiz } = await generateStageExam(userId, params.stageId);
      setQuiz(quiz);
      setPhase("exam");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setPhase("intro");
    }
  }, [user, params.stageId]);

  const handleComplete = async (result: QuizCompleteResult) => {
    const userId = getUserId();
    if (!userId) return;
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
    const built: StageExamAttempt = {
      stageId: params.stageId,
      takenAt: new Date().toISOString(),
      score: details.length ? correct / details.length : 0,
      passed: correct >= PASS_THRESHOLD,
      details,
    };
    try {
      await submitStageExam(userId, built);
      setResult(built);
      setPhase("result");
      reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
    } finally {
      setSubmitting(false);
    }
  };

  if (userLoading) return <Loading />;
  if (!user || !stage) return <Loading />;

  const attemptsLeft = remainingExamAttemptsToday(user, params.stageId);
  const canStart = canTakeStageExam(user, params.stageId);

  if (phase === "loading")
    return <AiLoading text="در حال ساختن آزمون پایان سرفصل..." />;

  if (phase === "exam" && quiz) {
    return (
      <div className="flex flex-col gap-3 pt-2">
        <BackLink href={`/path/${params.stageId}`} label="بازگشت" />
        <h1 className="text-xl font-bold text-ink">آزمون پایان سرفصل</h1>
        <p className="-mt-2 text-sm text-muted">{stage.title}</p>
        <QuizFlow
          questions={quiz.questions}
          mode="stage"
          onComplete={handleComplete}
          submitting={submitting}
        />
      </div>
    );
  }

  if (phase === "result" && result) {
    const correct = result.details.filter(
      (d) => d.selectedIndex === d.correctIndex,
    ).length;
    const total = result.details.length;
    return (
      <div className="flex flex-col gap-5 pt-2">
        <div className="glass-strong animate-pop rounded-3xl p-6 text-center">
          <p className="text-4xl">{result.passed ? "🎉" : "💪"}</p>
          <h1 className="mt-2 text-2xl font-bold text-ink">
            {correct} از {total} درست
          </h1>
          <p className="mt-2 text-sm text-muted">
            {result.passed
              ? "عالی! سرفصل بعدی باز شد."
              : `برای قبولی حداقل ${PASS_THRESHOLD} سؤال درست لازم است.`}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {result.passed ? (
            <Link href="/path">
              <PrimaryButton>ادامه مسیر</PrimaryButton>
            </Link>
          ) : attemptsLeft > 0 ? (
            <PrimaryButton onClick={startExam}>تلاش دوباره</PrimaryButton>
          ) : (
            <p className="glass rounded-2xl p-4 text-center text-sm text-muted">
              امروز ۲ بار در این آزمون شرکت کردی. فردا دوباره امتحان کن.
            </p>
          )}
          <Link
            href={`/path/${params.stageId}`}
            className="glass rounded-2xl px-5 py-3 text-center text-sm font-semibold text-ink"
          >
            بازگشت به سرفصل
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 pt-2">
      <BackLink href={`/path/${params.stageId}`} label="بازگشت" />
      <header className="glass-strong animate-in rounded-3xl p-5">
        <p className="text-xs text-honey-600">آزمون پایان سرفصل</p>
        <h1 className="mt-1 text-xl font-bold text-ink">{stage.title}</h1>
        <ul className="mt-4 flex flex-col gap-2 text-sm text-muted">
          <li>• ۱۰ سؤال چهارگزینه‌ای از مطالب این سرفصل</li>
          <li>• حداقل {PASS_THRESHOLD} پاسخ درست برای قبولی</li>
          <li>• حداکثر ۲ بار در روز</li>
        </ul>
        {attemptsLeft < 2 && (
          <p className="mt-3 text-xs text-honey-600">
            {attemptsLeft} تلاش باقی‌مانده برای امروز
          </p>
        )}
      </header>

      {error && <ErrorBox message={error} onRetry={canStart ? startExam : undefined} />}

      <PrimaryButton onClick={startExam} disabled={!canStart}>
        {canStart ? "شروع آزمون" : "هنوز آماده نیستی"}
      </PrimaryButton>
    </div>
  );
}
