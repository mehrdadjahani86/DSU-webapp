"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useUser } from "@/lib/useUser";
import { BackLink, Loading } from "@/components/ui";

export default function StagePage() {
  const params = useParams<{ stageId: string }>();
  const { user, loading } = useUser();

  if (loading) return <Loading />;
  const stage = user?.roadmap?.stages.find((s) => s.id === params.stageId);
  if (!stage)
    return (
      <div className="pt-10 text-center text-sm text-muted">
        مرحله یافت نشد.
        <div className="mt-4">
          <BackLink href="/path" label="بازگشت به نقشه راه" />
        </div>
      </div>
    );

  const completed = new Set(user!.progress.completedLessons);

  return (
    <div className="flex flex-col gap-5 pt-2">
      <BackLink href="/path" label="نقشه راه" />

      <header className="glass-strong animate-in rounded-3xl p-5">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[10px] text-teal-600">
            {stage.topic}
          </span>
          <span className="text-[10px] text-muted">مرحله {stage.order} · {stage.level}</span>
        </div>
        <h1 className="mt-2 text-xl font-bold text-ink">{stage.title}</h1>
        <p className="mt-1 text-sm leading-7 text-muted">{stage.summary}</p>

        {stage.objectives.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold text-honey-600">
              توی این مرحله یاد می‌گیری:
            </p>
            <ul className="flex flex-col gap-1.5">
              {stage.objectives.map((o, i) => (
                <li key={i} className="flex gap-2 text-sm text-ink">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-honey" />
                  {o}
                </li>
              ))}
            </ul>
          </div>
        )}
      </header>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold text-ink">میکروکلاس‌ها</p>
        {stage.lessons.map((l, i) => {
          const done = completed.has(l.id);
          return (
            <Link key={l.id} href={`/learn/${stage.id}/${l.id}`}>
              <div className="glass flex items-center gap-3 rounded-2xl p-4 transition active:scale-[0.99]">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                    done ? "btn-teal" : "bg-honey/15 text-honey-600"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-ink">{l.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{l.summary}</p>
                </div>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--honey)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 6l-6 6 6 6" />
                </svg>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
