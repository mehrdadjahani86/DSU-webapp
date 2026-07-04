"use client";

import { useRef, useState } from "react";
import type { QuizQuestion } from "@/lib/types";
import { useSound } from "@/lib/sound";
import { PrimaryButton, ProgressBar } from "./ui";

export interface QuizAnswer {
  question: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number;
  explanation: string;
}

export interface QuizCompleteResult {
  answers: QuizAnswer[];
  firstTryCorrect: number;
  totalQuestions: number;
}

type Phase = "question" | "feedback" | "wrong-explain";

export interface QuizFlowProps {
  questions: QuizQuestion[];
  mode: "lesson" | "stage";
  onComplete: (result: QuizCompleteResult) => void;
  submitting?: boolean;
}

export default function QuizFlow({
  questions,
  mode,
  onComplete,
  submitting = false,
}: QuizFlowProps) {
  const [round, setRound] = useState(0);
  const [queue, setQueue] = useState<QuizQuestion[]>(questions);
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("question");
  const [allAnswers, setAllAnswers] = useState<QuizAnswer[]>([]);
  const [roundAnswers, setRoundAnswers] = useState<QuizAnswer[]>([]);
  const [pendingAnswer, setPendingAnswer] = useState<QuizAnswer | null>(null);
  const firstTryRef = useRef<QuizAnswer[] | null>(null);
  const { play } = useSound();

  const current = queue[idx];
  if (!current) return null;

  const isReview = round > 0;
  const totalInRound = queue.length;
  const progressPct = ((idx + (phase !== "question" ? 1 : 0)) / totalInRound) * 100;

  const makeAnswer = (q: QuizQuestion, sel: number): QuizAnswer => ({
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    selectedIndex: sel,
    explanation: q.explanation,
  });

  const finishRound = (finalRoundAnswers: QuizAnswer[]) => {
    const merged = [...allAnswers.filter(
      (a) => !finalRoundAnswers.some((r) => r.question === a.question),
    ), ...finalRoundAnswers];

    if (mode === "lesson" && round === 0 && !firstTryRef.current) {
      firstTryRef.current = finalRoundAnswers;
    }

    if (mode === "lesson") {
      const wrongQs = finalRoundAnswers
        .filter((a) => a.selectedIndex !== a.correctIndex)
        .map((a) => questions.find((q) => q.question === a.question)!)
        .filter(Boolean);

      if (wrongQs.length > 0) {
        setAllAnswers(merged);
        setQueue(wrongQs);
        setIdx(0);
        setRound((r) => r + 1);
        setRoundAnswers([]);
        setSelected(null);
        setPhase("question");
        return;
      }
    }

    const final = merged.length ? merged : finalRoundAnswers;
    const firstTry = firstTryRef.current ?? final;
    const firstTryCorrect = firstTry.filter(
      (a) => a.selectedIndex === a.correctIndex,
    ).length;
    play("quizEnd");
    onComplete({
      answers: final,
      firstTryCorrect,
      totalQuestions: questions.length,
    });
  };

  const confirm = () => {
    if (selected === null) return;
    const answer = makeAnswer(current, selected);
    setPendingAnswer(answer);
    setRoundAnswers((prev) => [...prev, answer]);
    const correct = selected === current.correctIndex;
    play(correct ? "correct" : "wrong");
    setPhase(correct ? "feedback" : "wrong-explain");
  };

  const advance = () => {
    const latest = pendingAnswer
      ? [...roundAnswers.filter((a) => a.question !== pendingAnswer.question), pendingAnswer]
      : roundAnswers;

    if (idx + 1 < queue.length) {
      setIdx((i) => i + 1);
      setSelected(null);
      setPendingAnswer(null);
      setPhase("question");
    } else {
      finishRound(latest);
    }
  };

  const correct = selected !== null && selected === current.correctIndex;

  if (phase === "feedback" || (phase === "wrong-explain" && correct)) {
    return (
      <div className="flex flex-col gap-5 pt-2">
        <ProgressBar value={progressPct} />
        <div
          key={`fb-${current.id}-${round}-${idx}`}
          className="glass-strong animate-slide-next rounded-3xl p-6"
        >
          <p className="mb-4 text-sm font-semibold text-ink">{current.question}</p>
          <OptionList
            options={current.options}
            selectedIndex={selected!}
            correctIndex={current.correctIndex}
            showFeedback
          />
        </div>
        <PrimaryButton onClick={advance}>
          {idx + 1 >= queue.length && !isReview ? "ادامه" : "سؤال بعدی"}
        </PrimaryButton>
      </div>
    );
  }

  if (phase === "wrong-explain") {
    const wrongOption = current.options[selected!];
    return (
      <div className="flex flex-col gap-5 pt-2">
        <ProgressBar value={progressPct} />
        <div
          key={`we-${current.id}-${round}-${idx}`}
          className="glass-strong animate-slide-next rounded-3xl p-6"
        >
          <p className="mb-4 text-sm font-semibold text-ink">{current.question}</p>
          <OptionList
            options={current.options}
            selectedIndex={selected!}
            correctIndex={current.correctIndex}
            showFeedback
          />
        </div>
        <div className="animate-slide-next rounded-3xl border-r-4 border-r-honey bg-honey/10 p-5">
          {mode === "stage" ? (
            <>
              <p className="text-xs font-semibold text-honey-600">چرا این گزینه اشتباه بود؟</p>
              <p className="mt-2 text-sm font-bold text-red-700">{wrongOption}</p>
            </>
          ) : (
            <>
              <p className="text-xs font-semibold text-honey-600">چرا این جواب درسته؟</p>
              <p className="mt-2 text-sm font-bold text-teal-600">
                {current.options[current.correctIndex]}
              </p>
            </>
          )}
          {current.explanation && (
            <p className="mt-2 text-sm leading-7 text-muted">{current.explanation}</p>
          )}
        </div>
        <PrimaryButton onClick={advance} disabled={submitting}>
          {mode === "lesson" && isReview ? "دوباره امتحان کن" : "سؤال بعدی"}
        </PrimaryButton>
      </div>
    );
  }

  return (
    <div className="flex min-h-[60dvh] flex-col gap-6 pt-2">
      <div>
        <div className="mb-2 flex items-center justify-between text-xs text-muted">
          <span>
            {isReview ? "مرور · " : ""}
            سؤال {idx + 1} از {totalInRound}
          </span>
        </div>
        <ProgressBar value={progressPct} />
      </div>

      <div
        key={`${current.id}-${round}-${idx}`}
        className="glass-strong animate-slide-next flex-1 rounded-3xl p-6"
      >
        <h2 className="text-lg font-bold leading-8 text-ink">{current.question}</h2>
        <div className="mt-5 flex flex-col gap-3">
          {current.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => setSelected(i)}
              className={`flex items-center gap-3 rounded-2xl border p-4 text-right text-sm transition ${
                selected === i
                  ? "border-honey bg-honey/15 font-semibold text-ink"
                  : "border-teal/30 bg-white/50 text-ink"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                  selected === i ? "btn-primary" : "bg-teal/20 text-teal-600"
                }`}
              >
                {i + 1}
              </span>
              {opt}
            </button>
          ))}
        </div>
      </div>

      <PrimaryButton onClick={confirm} disabled={selected === null}>
        تأیید پاسخ
      </PrimaryButton>
    </div>
  );
}

function OptionList({
  options,
  selectedIndex,
  correctIndex,
  showFeedback,
}: {
  options: string[];
  selectedIndex: number;
  correctIndex: number;
  showFeedback: boolean;
}) {
  return (
    <div className="flex flex-col gap-2.5">
      {options.map((opt, i) => {
        let cls = "border-teal/30 bg-white/50 text-ink";
        if (showFeedback) {
          if (i === correctIndex) cls = "border-teal bg-teal/25 font-semibold text-ink";
          else if (i === selectedIndex && i !== correctIndex)
            cls = "border-red-400 bg-red-50 font-semibold text-red-700";
        } else if (i === selectedIndex) {
          cls = "border-honey bg-honey/15 font-semibold text-ink";
        }
        return (
          <div
            key={i}
            className={`flex items-center gap-3 rounded-2xl border p-3.5 text-sm ${cls}`}
          >
            {showFeedback && i === correctIndex && (
              <span className="text-teal-600">✓</span>
            )}
            {showFeedback && i === selectedIndex && i !== correctIndex && (
              <span className="text-red-500">✕</span>
            )}
            {opt}
          </div>
        );
      })}
    </div>
  );
}
