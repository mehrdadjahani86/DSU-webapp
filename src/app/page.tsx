"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useUser } from "@/lib/useUser";
import { triggerRoadmapBuild } from "@/lib/client";
import { getUserId } from "@/lib/client";
import Modal from "@/components/Modal";
import { Loading, PrimaryButton, ProgressBar, SparkIcon } from "@/components/ui";
import type { User } from "@/lib/types";

export default function Page() {
  return (
    <Suspense fallback={<Loading text="در حال بارگذاری..." />}>
      <HomePage />
    </Suspense>
  );
}

function HomePage() {
  const { user, loading, reload } = useUser();
  const searchParams = useSearchParams();
  const [showRoadmapModal, setShowRoadmapModal] = useState(false);

  useEffect(() => {
    if (searchParams.get("roadmap") === "building" || user?.roadmapStatus === "building") {
      setShowRoadmapModal(true);
    }
  }, [searchParams, user?.roadmapStatus]);

  useEffect(() => {
    if (user?.roadmapStatus !== "building") return;
    const id = setInterval(() => void reload(), 8000);
    return () => clearInterval(id);
  }, [user?.roadmapStatus, reload]);

  if (loading) return <Loading text="در حال بارگذاری..." />;
  if (!user) return <Welcome />;
  if (!user.selectedCertificateId) return <ResumeSelectCourse user={user} />;
  if (!user.roadmap && user.roadmapStatus !== "building")
    return <ResumeOnboarding user={user} />;

  return (
    <>
      {user.roadmapStatus === "building" ? (
        <BuildingDashboard user={user} onRetry={reload} />
      ) : (
        <Dashboard user={user} />
      )}
      <Modal
        open={showRoadmapModal}
        title="میراث داره مسیر تو رو می‌سازه"
        onConfirm={() => setShowRoadmapModal(false)}
      >
        <p>
          آزمون تشخیصیت تموم شد! الان میراث داره پروفایل و نقشه راه اختصاصیت رو
          طراحی می‌کنه. وقتی آماده شد بهت خبر می‌دیم.
        </p>
      </Modal>
    </>
  );
}

function Welcome() {
  return (
    <div className="flex flex-col gap-6 pt-6">
      <div className="animate-in flex flex-col items-center gap-3 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl btn-primary">
          <SparkIcon />
        </span>
        <h1 className="text-2xl font-bold text-ink">آکادمی هوشمند میراث</h1>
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

function ResumeSelectCourse({ user }: { user: User }) {
  return (
    <div className="flex flex-col gap-5 pt-8">
      <div className="glass animate-in rounded-3xl p-6 text-center">
        <h2 className="text-xl font-bold text-ink">سلام {user.callName} 👋</h2>
        <p className="mt-2 text-sm leading-7 text-muted">
          حالا موضوع و سرتیفیکیت مورد نظرت رو انتخاب کن — میراث مسیر اختصاصیت رو می‌سازه.
        </p>
      </div>
      <Link href="/select-course">
        <PrimaryButton>انتخاب مسیر یادگیری</PrimaryButton>
      </Link>
    </div>
  );
}

function ResumeOnboarding({ user }: { user: User }) {
  return (
    <div className="flex flex-col gap-5 pt-8">
      <div className="glass animate-in rounded-3xl p-6 text-center">
        <h2 className="text-xl font-bold text-ink">سلام {user.callName} 👋</h2>
        <p className="mt-2 text-sm leading-7 text-muted">
          اطلاعات اولیه‌ات ثبت شد. با یک آزمون کوتاه سطحت رو می‌سنجیم تا میراث مسیر
          مخصوص خودت رو بسازه.
        </p>
      </div>
      <Link href="/diagnostic">
        <PrimaryButton>شروع آزمون تشخیصی</PrimaryButton>
      </Link>
    </div>
  );
}

function BuildingDashboard({
  user,
  onRetry,
}: {
  user: User;
  onRetry: () => void;
}) {
  const retry = async () => {
    const id = getUserId();
    if (id) {
      await triggerRoadmapBuild(id);
      onRetry();
    }
  };

  return (
    <div className="flex flex-col gap-5 pt-4">
      <header>
        <p className="text-sm text-muted">سلام</p>
        <h1 className="text-xl font-bold text-ink">{user.callName} 👋</h1>
      </header>
      <div className="glass-strong animate-in rounded-3xl p-6 text-center">
        <p className="text-3xl">🗺️</p>
        <h2 className="mt-2 text-lg font-bold text-ink">
          {user.roadmapStatus === "error"
            ? "ساخت مسیر با مشکل مواجه شد"
            : "میراث داره مسیر تو رو می‌سازه..."}
        </h2>
        <p className="mt-2 text-sm leading-7 text-muted">
          {user.roadmapStatus === "error"
            ? "نگران نباش — می‌تونی دوباره تلاش کنی."
            : "پروفایل و نقشه راه اختصاصیت داره آماده می‌شه. وقتی تموم شد بهت خبر می‌دیم."}
        </p>
        {user.roadmapStatus === "building" && (
          <div className="mt-4">
            <ProgressBar value={45} />
          </div>
        )}
        {user.roadmapStatus === "error" && (
          <PrimaryButton className="mt-4" onClick={() => void retry()}>
            تلاش دوباره
          </PrimaryButton>
        )}
      </div>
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
