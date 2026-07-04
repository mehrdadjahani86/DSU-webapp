"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { getCourses } from "@/lib/client";
import { getChapterIcon } from "@/lib/courses";
import { useUser } from "@/lib/useUser";
import {
  allLessonsDone,
  canTakeStageExam,
  getLessonLockReason,
  getStageLockReason,
  isStageLocked,
} from "@/lib/progress";
import Modal from "@/components/Modal";
import QuizHistoryDots, { isGoldenLesson } from "@/components/QuizHistoryDots";
import { BackLink, Loading, PrimaryButton } from "@/components/ui";
import type { CourseTopic } from "@/lib/types";

export default function StagePage() {
  const params = useParams<{ stageId: string }>();
  const { user, loading } = useUser();
  const [courses, setCourses] = useState<CourseTopic[]>([]);
  const [lockMessage, setLockMessage] = useState<string | null>(null);

  useEffect(() => {
    getCourses()
      .then((d) => setCourses(d.courses))
      .catch(() => {});
  }, []);

  if (loading) return <Loading />;
  const stage = user?.roadmap?.stages.find((s) => s.id === params.stageId);
  if (!stage || !user)
    return (
      <div className="pt-10 text-center text-sm text-muted">
        سرفصل یافت نشد.
        <div className="mt-4">
          <BackLink href="/path" label="بازگشت به نقشه راه" />
        </div>
      </div>
    );

  if (isStageLocked(user, stage.id)) {
    return (
      <div className="flex flex-col gap-5 pt-10 text-center">
        <p className="text-3xl">🔒</p>
        <p className="text-sm text-muted">{getStageLockReason()}</p>
        <BackLink href="/path" label="بازگشت به نقشه راه" />
      </div>
    );
  }

  const completed = new Set(user.progress.completedLessons);
  const examPassed = user.progress.passedStageExams.includes(stage.id);
  const lessonsDone = allLessonsDone(user, stage);
  const examReady = canTakeStageExam(user, stage.id);
  const chapterIcon = getChapterIcon(
    courses,
    user.selectedCertificateId,
    stage.chapterId,
  );

  return (
    <>
      <div className="flex flex-col gap-5 pt-2">
        <BackLink href="/path" label="نقشه راه" />

        <header className="glass-strong animate-in rounded-3xl p-5">
          <div className="flex items-start gap-3">
            {chapterIcon ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={chapterIcon}
                alt=""
                className="h-12 w-12 shrink-0 rounded-2xl object-cover"
              />
            ) : null}
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[10px] text-teal-600">
                  {stage.topic}
                </span>
                <span className="text-[10px] text-muted">
                  سرفصل {stage.order} · {stage.level}
                </span>
              </div>
              <h1 className="mt-2 text-xl font-bold text-ink">{stage.title}</h1>
              <p className="mt-1 text-sm leading-7 text-muted">{stage.summary}</p>
            </div>
          </div>

          {stage.objectives.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-honey-600">
                توی این سرفصل یاد می‌گیری:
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
            const prevDone =
              i === 0 || completed.has(stage.lessons[i - 1].id);
            const clickable = prevDone || done;
            const golden = isGoldenLesson(user.quizHistory, l.id);

            const row = (
              <div
                className={`glass flex items-center gap-3 rounded-2xl p-4 transition ${
                  golden ? "golden-lesson" : ""
                } ${clickable ? "active:scale-[0.99]" : "opacity-50"}`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${
                    done ? "btn-teal" : golden ? "bg-honey text-white" : "bg-honey/15 text-honey-600"
                  }`}
                >
                  {golden ? "★" : done ? "✓" : i + 1}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-ink">{l.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{l.summary}</p>
                  <QuizHistoryDots history={user.quizHistory} lessonId={l.id} />
                </div>
                {clickable && (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--honey)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M15 6l-6 6 6 6" />
                  </svg>
                )}
              </div>
            );

            if (!clickable) {
              return (
                <button
                  key={l.id}
                  type="button"
                  className="text-right"
                  onClick={() => setLockMessage(getLessonLockReason())}
                >
                  {row}
                </button>
              );
            }
            return (
              <Link key={l.id} href={`/learn/${stage.id}/${l.id}`}>
                {row}
              </Link>
            );
          })}
        </div>

        {lessonsDone && !examPassed && (
          <div className="glass animate-in rounded-3xl p-5">
            <p className="text-sm font-semibold text-ink">آزمون پایان سرفصل</p>
            <p className="mt-1 text-xs text-muted">
              همه میکروکلاس‌ها تمام شد. برای باز شدن سرفصل بعدی آزمون بده.
            </p>
            {examReady ? (
              <Link href={`/stage-exam/${stage.id}`}>
                <PrimaryButton className="mt-4">شروع آزمون</PrimaryButton>
              </Link>
            ) : (
              <p className="mt-3 text-xs text-honey-600">
                امروز ۲ بار در این آزمون شرکت کردی. فردا دوباره تلاش کن.
              </p>
            )}
          </div>
        )}

        {examPassed && (
          <div className="glass rounded-3xl p-4 text-center text-sm text-teal-600">
            ✓ آزمون این سرفصل قبول شده
          </div>
        )}
      </div>

      <Modal
        open={!!lockMessage}
        title="این میکروکلاس هنوز قفله"
        onConfirm={() => setLockMessage(null)}
      >
        {lockMessage}
      </Modal>
    </>
  );
}
