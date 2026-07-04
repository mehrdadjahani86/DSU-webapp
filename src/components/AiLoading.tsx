"use client";

import { useEffect, useState } from "react";
import { randomTip } from "@/lib/loading-tips";
import { ProgressBar, SparkIcon } from "./ui";

/**
 * AI loading state: animated progress bar + rotating tips every 8 seconds.
 */
export function AiLoading({ text }: { text: string }) {
  const [progress, setProgress] = useState(8);
  const [tip, setTip] = useState(randomTip);

  useEffect(() => {
    const progressTimer = setInterval(() => {
      setProgress((p) => {
        if (p >= 92) return 92;
        const bump = p < 40 ? 4 : p < 70 ? 2.5 : 1;
        return Math.min(92, p + bump);
      });
    }, 1200);

    const tipTimer = setInterval(() => setTip(randomTip()), 8000);

    return () => {
      clearInterval(progressTimer);
      clearInterval(tipTimer);
    };
  }, []);

  return (
    <div className="glass animate-in flex flex-col items-center gap-5 rounded-3xl p-8 text-center">
      <div className="relative flex h-16 w-16 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-honey/30" />
        <span className="relative flex h-12 w-12 items-center justify-center rounded-full btn-primary">
          <SparkIcon />
        </span>
      </div>

      <div className="w-full">
        <p className="text-sm font-medium text-ink">{text}</p>
        <p className="mt-1 text-xs text-muted">لطفاً صبر کنید…</p>
        <div className="mt-4">
          <ProgressBar value={progress} />
        </div>
      </div>

      <div
        key={tip}
        className="animate-in w-full rounded-2xl bg-teal/10 px-4 py-3 text-xs leading-6 text-ink"
      >
        💡 {tip}
      </div>
    </div>
  );
}

/** @deprecated Use AiLoading instead */
export function AiThinking({ text }: { text: string }) {
  return <AiLoading text={text} />;
}
