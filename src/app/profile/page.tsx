"use client";

import Link from "next/link";
import { useUser } from "@/lib/useUser";
import { clearUserId } from "@/lib/client";
import { Loading, PrimaryButton, ProgressBar, Tag } from "@/components/ui";
import type { User } from "@/lib/types";

export default function ProfilePage() {
  const { user, loading } = useUser();

  if (loading) return <Loading />;
  if (!user)
    return (
      <div className="pt-10 text-center">
        <p className="text-sm text-muted">هنوز پروفایلی نداری.</p>
        <Link href="/onboarding">
          <PrimaryButton className="mt-4">شروع کن</PrimaryButton>
        </Link>
      </div>
    );

  return <ProfileView user={user} />;
}

function ProfileView({ user }: { user: User }) {
  const stages = user.roadmap?.stages ?? [];
  const totalLessons = stages.reduce((a, s) => a + s.lessons.length, 0);
  const done = user.progress.completedLessons.length;
  const pct = totalLessons ? Math.round((done / totalLessons) * 100) : 0;
  const allDone = totalLessons > 0 && done >= totalLessons;
  const p = user.profile;

  return (
    <div className="flex flex-col gap-5 pt-2">
      <header className="glass-strong animate-in flex items-center gap-4 rounded-3xl p-5">
        <span className="flex h-16 w-16 items-center justify-center rounded-3xl btn-primary text-2xl font-bold text-white">
          {user.callName.slice(0, 1)}
        </span>
        <div>
          <h1 className="text-xl font-bold text-ink">{user.callName}</h1>
          <p className="text-sm text-muted">سطح: {p?.level ?? "—"}</p>
          <p className="mt-1 text-xs text-muted">
            🔥 {user.streak.count} روز · {user.progress.xp} امتیاز
          </p>
        </div>
      </header>

      <div className="glass animate-in rounded-3xl p-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-semibold text-ink">پیشرفت مسیر</p>
          <p className="text-sm font-bold text-honey-600">{pct}%</p>
        </div>
        <ProgressBar value={pct} />
      </div>

      {allDone && (
        <Certificate user={user} />
      )}

      {p?.summary && (
        <div className="glass animate-in rounded-3xl p-5">
          <p className="mb-2 text-sm font-semibold text-ink">درباره تو</p>
          <p className="text-sm leading-7 text-muted">{p.summary}</p>
        </div>
      )}

      {p && p.tags.length > 0 && (
        <div className="glass animate-in rounded-3xl p-5">
          <p className="mb-3 text-sm font-semibold text-ink">تگ‌های پروفایل</p>
          <div className="flex flex-wrap gap-2">
            {p.tags.map((t, i) => (
              <Tag key={i}>{t}</Tag>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3">
        {p && p.strengths.length > 0 && (
          <div className="glass animate-in rounded-3xl p-5">
            <p className="mb-2 text-sm font-semibold text-teal-600">نقاط قوت</p>
            <ul className="flex flex-col gap-1.5">
              {p.strengths.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm text-ink">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
        {p && p.weaknesses.length > 0 && (
          <div className="glass animate-in rounded-3xl p-5">
            <p className="mb-2 text-sm font-semibold text-honey-600">
              نقاطی که باید تقویت کنی
            </p>
            <ul className="flex flex-col gap-1.5">
              {p.weaknesses.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm text-ink">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-honey" />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <button
        onClick={() => {
          if (confirm("می‌خوای از این پروفایل خارج بشی و از نو شروع کنی؟")) {
            clearUserId();
            location.href = "/";
          }
        }}
        className="glass rounded-2xl px-5 py-3 text-center text-sm font-semibold text-muted"
      >
        خروج و شروع دوباره
      </button>
    </div>
  );
}

function Certificate({ user }: { user: User }) {
  const date = new Date().toLocaleDateString("fa-IR");
  const certTitle = user.roadmap?.goal ?? "مسیر یادگیری";

  return (
    <div className="animate-pop rounded-3xl border-2 border-honey/50 bg-gradient-to-br from-honey/15 to-teal/15 p-6 text-center backdrop-blur">
      <p className="text-3xl">🎓</p>
      <p className="mt-2 text-xs text-muted">گواهینامه پایان دوره</p>
      <h2 className="mt-1 text-lg font-bold text-ink">{user.callName}</h2>
      <p className="mt-2 text-sm leading-7 text-ink">
        «{certTitle}» را با موفقیت به پایان رساند.
      </p>
      <p className="mt-3 text-xs text-muted">Miras · آکادمی هوشمند میراث · {date}</p>
      <div className="mt-4 flex flex-col gap-2">
        <p className="text-[11px] text-teal-600">
          این دستاورد را می‌توانی در LinkedIn به اشتراک بگذاری.
        </p>
        <button
          onClick={() => {
            const text = `من «${certTitle}» را در آکادمی هوشمند میراث (Miras) به پایان رساندم! 🎓`;
            const url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(window.location.origin)}`;
            window.open(
              `https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(window.location.origin)}&title=${encodeURIComponent(text)}`,
              "_blank",
              "width=600,height=500",
            );
          }}
          className="mx-auto flex items-center gap-2 rounded-2xl bg-[#0077B5] px-5 py-2.5 text-xs font-semibold text-white"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
          </svg>
          اشتراک‌گذاری در LinkedIn
        </button>
      </div>
    </div>
  );
}
