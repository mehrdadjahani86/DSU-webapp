"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getCourses } from "@/lib/client";
import { useUser } from "@/lib/useUser";
import { getChapterIcon } from "@/lib/courses";
import {
  canTakeStageExam,
  getStageLockReason,
  isStageLocked,
} from "@/lib/progress";
import { triggerRoadmapBuild, getUserId } from "@/lib/client";
import Modal from "@/components/Modal";
import { Loading, PrimaryButton, ProgressBar } from "@/components/ui";
import type { CourseTopic, RoadmapStage, User } from "@/lib/types";

export default function PathPage() {
  const { user, loading, reload } = useUser();
  const [courses, setCourses] = useState<CourseTopic[]>([]);
  const [lockModal, setLockModal] = useState<string | null>(null);

  useEffect(() => {
    getCourses()
      .then((d) => setCourses(d.courses))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.roadmapStatus === "building") {
      const id = setInterval(() => void reload(), 8000);
      return () => clearInterval(id);
    }
  }, [user?.roadmapStatus, reload]);

  if (loading) return <Loading />;
  if (!user) return <NoUser />;
  if (!user.selectedCertificateId)
    return (
      <div className="pt-10 text-center">
        <p className="text-sm text-muted">ابتدا مسیر یادگیری را انتخاب کن.</p>
        <Link href="/select-course" className="mt-4 inline-block text-honey-600">
          انتخاب دوره
        </Link>
      </div>
    );

  if (user.roadmapStatus === "building") {
    return <BuildingPath user={user} onRetry={reload} />;
  }

  if (user.roadmapStatus === "error") {
    return <ErrorPath onRetry={reload} />;
  }

  if (!user.roadmap)
    return (
      <div className="pt-10 text-center">
        <p className="text-sm text-muted">هنوز نقشه راهی نداری.</p>
        <Link href="/diagnostic" className="mt-4 inline-block text-honey-600">
          شروع آزمون تشخیصی
        </Link>
      </div>
    );

  return (
    <>
      <RoadmapView
        user={user}
        courses={courses}
        onLockedClick={() => setLockModal(getStageLockReason())}
      />
      <Modal
        open={!!lockModal}
        title="این سرفصل هنوز قفله"
        onConfirm={() => setLockModal(null)}
      >
        {lockModal}
      </Modal>
    </>
  );
}

function NoUser() {
  return (
    <div className="pt-10 text-center">
      <p className="text-sm text-muted">برای دیدن مسیر، اول ثبت‌نام کن.</p>
      <Link href="/onboarding" className="mt-4 inline-block text-honey-600">
        شروع کن
      </Link>
    </div>
  );
}

function BuildingPath({ user, onRetry }: { user: User; onRetry: () => void }) {
  return (
    <div className="flex flex-col gap-5 pt-2">
      <header>
        <h1 className="text-xl font-bold text-ink">نقشه راه تو</h1>
        <p className="mt-1 text-sm text-muted">
          میراث داره مسیر اختصاصی {user.callName} رو می‌سازه...
        </p>
      </header>
      <div className="glass-strong rounded-3xl p-6 text-center">
        <p className="text-3xl">🗺️</p>
        <ProgressBar value={50} />
        <p className="mt-3 text-xs text-muted">معمولاً چند دقیقه طول می‌کشه</p>
      </div>
    </div>
  );
}

function ErrorPath({ onRetry }: { onRetry: () => void }) {
  const retry = async () => {
    const id = getUserId();
    if (id) {
      await triggerRoadmapBuild(id);
      onRetry();
    }
  };
  return (
    <div className="flex flex-col gap-5 pt-10 text-center">
      <p className="text-sm text-muted">ساخت نقشه راه با مشکل مواجه شد.</p>
      <PrimaryButton onClick={() => void retry()}>تلاش دوباره</PrimaryButton>
    </div>
  );
}

function RoadmapView({
  user,
  courses,
  onLockedClick,
}: {
  user: User;
  courses: CourseTopic[];
  onLockedClick: () => void;
}) {
  const stages = user.roadmap!.stages;
  const completed = new Set(user.progress.completedLessons);
  const passedExams = new Set(user.progress.passedStageExams);

  const currentIdx = stages.findIndex(
    (s) => !passedExams.has(s.id) && !isStageLocked(user, s.id),
  );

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
          const locked = isStageLocked(user, s.id);
          const done = passedExams.has(s.id);
          const isCurrent = i === currentIdx;
          const doneLessons = s.lessons.filter((l) => completed.has(l.id)).length;
          const examReady = canTakeStageExam(user, s.id);
          const chapterIcon = getChapterIcon(
            courses,
            user.selectedCertificateId,
            s.chapterId,
          );

          const inner = (
            <StageCard
              stage={s}
              locked={locked}
              done={done}
              isCurrent={isCurrent}
              doneLessons={doneLessons}
              examReady={examReady}
              chapterIcon={chapterIcon}
            />
          );

          if (locked) {
            return (
              <button key={s.id} type="button" onClick={onLockedClick} className="text-right">
                {inner}
              </button>
            );
          }
          return (
            <Link key={s.id} href={`/path/${s.id}`}>
              {inner}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function StageCard({
  stage,
  locked,
  done,
  isCurrent,
  doneLessons,
  examReady,
  chapterIcon,
}: {
  stage: RoadmapStage;
  locked: boolean;
  done: boolean;
  isCurrent: boolean;
  doneLessons: number;
  examReady: boolean;
  chapterIcon?: string;
}) {
  return (
    <div
      className={`animate-in relative rounded-3xl p-5 transition ${
        locked
          ? "glass opacity-60"
          : isCurrent
            ? "glass-strong ring-2 ring-honey/60"
            : "glass"
      } ${!locked ? "active:scale-[0.99]" : ""}`}
    >
      <div className="flex items-start gap-3">
        {chapterIcon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={chapterIcon}
            alt=""
            className="h-10 w-10 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-sm font-bold ${
              done
                ? "btn-teal"
                : locked
                  ? "bg-muted/20 text-muted"
                  : isCurrent
                    ? "btn-primary"
                    : "bg-teal/15 text-teal-600"
            }`}
          >
            {locked ? "🔒" : done ? "✓" : stage.order}
          </span>
        )}
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[10px] text-teal-600">
              {stage.topic}
            </span>
            <span className="text-[10px] text-muted">{stage.level}</span>
          </div>
          <h3 className="mt-1 font-bold text-ink">{stage.title}</h3>
          <p className="mt-1 text-xs leading-6 text-muted">{stage.summary}</p>
          <p className="mt-2 text-[11px] text-muted">
            {doneLessons}/{stage.lessons.length} درس
            {examReady ? " · آماده آزمون پایان سرفصل" : ""}
            {locked ? " · قفل" : ""}
          </p>
        </div>
        {!locked && (
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--honey)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-1">
            <path d="M15 6l-6 6 6 6" />
          </svg>
        )}
      </div>
    </div>
  );
}
