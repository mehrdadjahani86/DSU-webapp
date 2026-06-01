"use client";

import Link from "next/link";
import { useUser } from "@/lib/useUser";
import { Loading, ProgressBar, PrimaryButton, SparkIcon } from "@/components/ui";
import type { User } from "@/lib/types";

export default function HomePage() {
  const { user, loading } = useUser();

  if (loading) return <Loading text="در حال بارگذاری..." />;
  if (!user) return <Welcome />;
  if (!user.roadmap) return <ResumeOnboarding user={user} />;
  return <Dashboard user={user} />;
}

function Welcome() {
  return (
    <div className="flex flex-col gap-6 pt-6">
      <div className="animate-in flex flex-col items-center gap-3 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl btn-primary">
          <SparkIcon />
        </span>
        <h1 className="text-2xl font-bold text-ink">دانشگاه دیجیتال</h1>
        <p className="max-w-xs text-sm leading-7 text-muted">
          مسیر ورود به دیجیتال مارکتینگ — شخصی‌سازی‌شده برای تو، با کمک هوش مصنوعی.
        </p>
      </div>

      <div className="glass animate-in rounded-3xl p-5">
        <ul className="flex flex-col gap-3 text-sm text-ink">
          <Feature text="شناخت سطح تو با یک آزمون کوتاه" />
          <Feature text="نقشه راه اختصاصی بر اساس هدف شغلی‌ات" />
          <Feature text="میکروکلاس‌های ۵ تا ۱۰ دقیقه‌ای و کوییز هوشمند" />
          <Feature text="گواهینامه پایان مسیر" />
        </ul>
      </div>

      <Link href="/onboarding">
        <PrimaryButton>بزن بریم شروع کنیم</PrimaryButton>
      </Link>
      <p className="text-center text-xs text-muted">کمتر از ۴ دقیقه تا مسیر شخصی تو</p>
    </div>
  );
}

function Feature({ text }: { text: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal/25 text-teal-600">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 13l4 4L19 7" />
        </svg>
      </span>
      {text}
    </li>
  );
}

function ResumeOnboarding({ user }: { user: User }) {
  return (
    <div className="flex flex-col gap-5 pt-8">
      <div className="glass animate-in rounded-3xl p-6 text-center">
        <h2 className="text-xl font-bold text-ink">سلام {user.callName} 👋</h2>
        <p className="mt-2 text-sm leading-7 text-muted">
          اطلاعات اولیه‌ات ثبت شد. حالا با یک آزمون کوتاه سطحت رو می‌سنجیم تا مسیر
          مخصوص خودت ساخته بشه.
        </p>
      </div>
      <Link href="/diagnostic">
        <PrimaryButton>شروع آزمون تشخیصی</PrimaryButton>
      </Link>
    </div>
  );
}

function Dashboard({ user }: { user: User }) {
  const stages = user.roadmap!.stages;
  const totalLessons = stages.reduce((a, s) => a + s.lessons.length, 0);
  const done = user.progress.completedLessons.length;
  const pct = totalLessons ? Math.round((done / totalLessons) * 100) : 0;

  let next: { stageId: string; lessonId: string; title: string } | null = null;
  for (const s of stages) {
    const l = s.lessons.find(
      (l) => !user.progress.completedLessons.includes(l.id),
    );
    if (l) {
      next = { stageId: s.id, lessonId: l.id, title: l.title };
      break;
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-center justify-between pt-2">
        <div>
          <p className="text-sm text-muted">سلام</p>
          <h1 className="text-xl font-bold text-ink">{user.callName} 👋</h1>
        </div>
        <div className="glass flex items-center gap-2 rounded-2xl px-3 py-2">
          <span className="text-lg">🔥</span>
          <div className="leading-tight">
            <p className="text-sm font-bold text-ink">{user.streak.count}</p>
            <p className="text-[10px] text-muted">روز پیاپی</p>
          </div>
        </div>
      </header>

      <div className="glass-strong animate-in rounded-3xl p-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold text-ink">پیشرفت کلی</p>
          <p className="text-sm font-bold text-honey-600">{pct}%</p>
        </div>
        <ProgressBar value={pct} />
        <p className="mt-2 text-xs text-muted">
          {done} از {totalLessons} درس کامل شده · {user.progress.xp} امتیاز
        </p>
      </div>

      {next ? (
        <div className="glass animate-in rounded-3xl p-5">
          <p className="text-xs text-muted">درس بعدی تو</p>
          <h3 className="mt-1 text-lg font-bold text-ink">{next.title}</h3>
          <Link href={`/learn/${next.stageId}/${next.lessonId}`}>
            <PrimaryButton className="mt-4">ادامه بده</PrimaryButton>
          </Link>
        </div>
      ) : (
        <div className="glass animate-in rounded-3xl p-6 text-center">
          <p className="text-3xl">🎓</p>
          <h3 className="mt-2 text-lg font-bold text-ink">مسیرت رو کامل کردی!</h3>
          <p className="mt-1 text-sm text-muted">
            گواهینامه‌ات توی صفحه پروفایل آماده‌ست.
          </p>
          <Link href="/profile">
            <PrimaryButton className="mt-4">دیدن گواهینامه</PrimaryButton>
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="مرحله‌ها" value={`${user.progress.completedStages.length}/${stages.length}`} />
        <StatCard label="سطح فعلی" value={user.profile?.level ?? "—"} />
      </div>

      <Link
        href="/path"
        className="glass flex items-center justify-between rounded-3xl p-4 transition active:scale-[0.99]"
      >
        <span className="text-sm font-semibold text-ink">دیدن کل نقشه راه</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--honey)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </Link>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-3xl p-4 text-center">
      <p className="text-lg font-bold text-ink">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{label}</p>
    </div>
  );
}
