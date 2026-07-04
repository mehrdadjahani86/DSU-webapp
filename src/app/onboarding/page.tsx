"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createUser,
  getOnboardingQuestions,
  setUserId,
  getUserId,
} from "@/lib/client";
import { useSound } from "@/lib/sound";
import type { OnboardingQuestion } from "@/lib/types";
import { Loading, PrimaryButton, ProgressBar, ErrorBox } from "@/components/ui";

export default function OnboardingPage() {
  const router = useRouter();
  const { play } = useSound();
  const [questions, setQuestions] = useState<OnboardingQuestion[] | null>(null);
  const [version, setVersion] = useState(1);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (getUserId()) {
      router.replace("/");
      return;
    }
    getOnboardingQuestions()
      .then((d) => {
        setQuestions(d.questions);
        setVersion(d.version);
      })
      .catch((e) => setError(e.message));
  }, [router]);

  if (error) return <ErrorBox message={error} onRetry={() => location.reload()} />;
  if (!questions) return <Loading text="در حال آماده‌سازی سؤال‌ها..." />;

  const q = questions[step];
  const value = answers[q.key] || "";
  const isLast = step === questions.length - 1;
  const canNext = value.trim().length > 0;

  const next = async () => {
    if (!canNext) return;
    if (!isLast) {
      play("onboardingStep");
      setStep((s) => s + 1);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { user } = await createUser(answers, version);
      setUserId(user.id);
      router.push("/select-course");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[80dvh] flex-col gap-6 pt-6">
      <div>
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span>آشنایی اولیه</span>
          <span>
            {step + 1} از {questions.length}
          </span>
        </div>
        <ProgressBar value={((step + 1) / questions.length) * 100} />
      </div>

      <div key={q.id} className="glass-strong animate-in flex-1 rounded-3xl p-6">
        <p className="mb-1 text-xs font-semibold text-honey-600">سؤال {step + 1}</p>
        <h2 className="text-lg font-bold leading-8 text-ink">{q.label}</h2>

        {q.multiline ? (
          <textarea
            autoFocus
            value={value}
            onChange={(e) =>
              setAnswers((a) => ({ ...a, [q.key]: e.target.value }))
            }
            placeholder={q.placeholder}
            rows={4}
            className="field mt-5 w-full resize-none p-4 text-sm leading-7"
          />
        ) : (
          <input
            autoFocus
            value={value}
            onChange={(e) =>
              setAnswers((a) => ({ ...a, [q.key]: e.target.value }))
            }
            placeholder={q.placeholder}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canNext) next();
            }}
            className="field mt-5 w-full p-4 text-sm"
          />
        )}
      </div>

      <div className="flex gap-3">
        {step > 0 && (
          <button
            onClick={() => setStep((s) => s - 1)}
            className="glass rounded-2xl px-5 py-3.5 text-sm font-semibold text-ink"
          >
            قبلی
          </button>
        )}
        <PrimaryButton onClick={next} disabled={!canNext || submitting}>
          {submitting
            ? "در حال ثبت..."
            : isLast
              ? "تمام شد، بریم آزمون"
              : "بعدی"}
        </PrimaryButton>
      </div>
    </div>
  );
}
