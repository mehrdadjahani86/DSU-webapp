"use client";

import Link from "next/link";
import { useUser } from "@/lib/useUser";
import { Loading, PrimaryButton } from "@/components/ui";
import type { RoadmapStage, User } from "@/lib/types";

export default function PathPage() {
  const { user, loading } = useUser();

  if (loading) return <Loading />;
  if (!user) return <NoUser />;
  if (!user.roadmap)
    return (
      <div className="pt-10 text-center">
        <p className="text-sm text-muted">هنوز نقشه راهی نداری.</p>
        <Link href="/diagnostic">
          <PrimaryButton className="mt-4">شروع آزمون تشخیصی</PrimaryButton>
        </Link>
      </div>
    );

  return <RoadmapView user={user} />;
}

function NoUser() {
  return (
    <div className="pt-10 text-center">
      <p className="text-sm text-muted">برای دیدن مسیر، اول ثبت‌نام کن.</p>
      <Link href="/onboarding">
        <PrimaryButton className="mt-4">شروع کن</PrimaryButton>
      </Link>
    </div>
  );
}

function RoadmapView({ user }: { user: User }) {
  const stages = user.roadmap!.stages;
  const completed = new Set(user.progress.completedLessons);

  const stageDone = (s: RoadmapStage) =>
    s.lessons.length > 0 && s.lessons.every((l) => completed.has(l.id));
  const stageStarted = (s: RoadmapStage) =>
    s.lessons.some((l) => completed.has(l.id));

  // The first not-completed stage is the "current" one.
  const currentIdx = stages.findIndex((s) => !stageDone(s));

  return (
    <div className="flex flex-col gap-5 pt-2">
      <header>
        <h1 className="text-xl font-bold text-ink">نقشه راه تو</h1>
        {user.roadmap!.goal && (
          <p className="mt-1 text-sm leading-7 text-muted">🎯 {user.roadmap!.goal}</p>
        )}
      </header>

      <div className="relative flex flex-col gap-4">
        {stages.map((s, i) => {
          const done = stageDone(s);
          const isCurrent = i === currentIdx;
          const doneLessons = s.lessons.filter((l) => completed.has(l.id)).length;
          return (
            <Link key={s.id} href={`/path/${s.id}`}>
              <div
                className={`animate-in relative rounded-3xl p-5 transition active:scale-[0.99] ${
                  isCurrent ? "glass-strong ring-2 ring-honey/60" : "glass"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${
                      done
                        ? "btn-teal"
                        : isCurrent
                          ? "btn-primary"
                          : "bg-teal/15 text-teal-600"
                    }`}
                  >
                    {done ? "✓" : s.order}
                  </span>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[10px] text-teal-600">
                        {s.topic}
                      </span>
                      <span className="text-[10px] text-muted">{s.level}</span>
                    </div>
                    <h3 className="mt-1 font-bold text-ink">{s.title}</h3>
                    <p className="mt-1 text-xs leading-6 text-muted">{s.summary}</p>
                    <p className="mt-2 text-[11px] text-muted">
                      {doneLessons}/{s.lessons.length} درس
                      {stageStarted(s) && !done ? " · در حال انجام" : ""}
                    </p>
                  </div>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--honey)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-1">
                    <path d="M15 6l-6 6 6 6" />
                  </svg>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
