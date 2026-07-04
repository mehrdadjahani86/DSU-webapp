"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  completeDiagnostic,
  fetchUser,
  generateDiagnostic,
  getUserId,
} from "@/lib/client";
import type {
  Difficulty,
  DiagnosticQuestion,
  DiagnosticResult,
} from "@/lib/types";
import { AiLoading } from "@/components/AiLoading";
import { ErrorBox, PrimaryButton, ProgressBar } from "@/components/ui";

const MAX_QUESTIONS = 6;
const ORDER: Difficulty[] = ["easy", "medium", "hard"];

function pickNext(
  pool: DiagnosticQuestion[],
  target: Difficulty,
): DiagnosticQuestion {
  const ti = ORDER.indexOf(target);
  let best = pool[0];
  let bestDist = Infinity;
  for (const q of pool) {
    const dist = Math.abs(ORDER.indexOf(q.difficulty) - ti);
    if (dist < bestDist) {
      bestDist = dist;
      best = q;
    }
  }
  return best;
}

export default function DiagnosticPage() {
  const router = useRouter();
  const [phase, setPhase] = useState<"loading" | "quiz" | "building" | "error">(
    "loading",
  );
  const [error, setError] = useState<string | null>(null);

  const [pool, setPool] = useState<DiagnosticQuestion[]>([]);
  const [current, setCurrent] = useState<DiagnosticQuestion | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [answered, setAnswered] = useState<DiagnosticResult["answers"]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const started = useRef(false);

  const start = useCallback(async () => {
    const userId = getUserId();
    if (!userId) {
      router.replace("/onboarding");
      return;
    }
    const { user } = await fetchUser(userId);
    if (!user.selectedCertificateId) {
      router.replace("/select-course");
      return;
    }
    setPhase("loading");
    setError(null);
    try {
      const { questions } = await generateDiagnostic(userId);
      if (!questions.length) throw new Error("سؤالی تولید نشد.");
      const first = pickNext(questions, "medium");
      setPool(questions.filter((q) => q.id !== first.id));
      setCurrent(first);
      setAnswered([]);
      setDifficulty("medium");
      setPhase("quiz");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setPhase("error");
    }
  }, [router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    start();
  }, [start]);

  const total = Math.min(MAX_QUESTIONS, answered.length + pool.length + 1);

  const confirm = async () => {
    if (selected === null || !current) return;
    const correct = selected === current.correctIndex;
    const nextAnswered = [
      ...answered,
      {
        questionId: current.id,
        topic: current.topic,
        selectedIndex: selected,
        correct,
      },
    ];
    setAnswered(nextAnswered);
    setSelected(null);

    const nextDiff: Difficulty = correct
      ? ORDER[Math.min(2, ORDER.indexOf(difficulty) + 1)]
      : ORDER[Math.max(0, ORDER.indexOf(difficulty) - 1)];
    setDifficulty(nextDiff);

    if (nextAnswered.length >= MAX_QUESTIONS || pool.length === 0) {
      void finish(nextAnswered);
      return;
    }
    const nxt = pickNext(pool, nextDiff);
    setPool((p) => p.filter((q) => q.id !== nxt.id));
    setCurrent(nxt);
  };

  const finish = async (final: DiagnosticResult["answers"]) => {
    const userId = getUserId();
    if (!userId) return;
    const scoreByTopic: DiagnosticResult["scoreByTopic"] = {};
    for (const a of final) {
      const s = (scoreByTopic[a.topic] ||= { correct: 0, total: 0 });
      s.total += 1;
      if (a.correct) s.correct += 1;
    }
    const diagnostic: DiagnosticResult = {
      answers: final,
      scoreByTopic,
      takenAt: new Date().toISOString(),
    };
    try {
      await completeDiagnostic(userId, diagnostic);
      router.push("/?roadmap=building");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setPhase("error");
    }
  };

  if (phase === "loading")
    return <AiLoading text="در حال ساختن آزمون تشخیصی مخصوص تو..." />;
  if (phase === "building")
    return <AiLoading text="عالی بود! میراث داره مسیر اختصاصیت رو طراحی می‌کنه..." />;
  if (phase === "error")
    return <ErrorBox message={error || "خطا"} onRetry={start} />;
  if (!current) return null;

  const idx = answered.length;

  return (
    <div className="flex min-h-[80dvh] flex-col gap-6 pt-6">
      <div>
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span>آزمون تشخیصی · {current.topic}</span>
          <span>
            {idx + 1} از {total}
          </span>
        </div>
        <ProgressBar value={((idx + 1) / total) * 100} />
      </div>

      <div key={current.id} className="glass-strong animate-in flex-1 rounded-3xl p-6">
        <span className="mb-3 inline-block rounded-full bg-teal/20 px-2.5 py-1 text-[10px] font-medium text-teal-600">
          {difficultyLabel(current.difficulty)}
        </span>
        <h2 className="text-lg font-bold leading-8 text-ink">{current.question}</h2>

        <div className="mt-5 flex flex-col gap-3">
          {current.options.map((opt, i) => {
            const active = selected === i;
            return (
              <button
                key={i}
                onClick={() => setSelected(i)}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-right text-sm transition ${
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
                  {i + 1}
                </span>
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      <PrimaryButton onClick={confirm} disabled={selected === null}>
        {idx + 1 >= total ? "پایان و ساخت مسیر" : "بعدی"}
      </PrimaryButton>
    </div>
  );
}

function difficultyLabel(d: Difficulty) {
  return { easy: "ساده", medium: "متوسط", hard: "سخت" }[d];
}
