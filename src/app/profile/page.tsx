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
        <Certificate name={user.callName} />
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

function Certificate({ name }: { name: string }) {
  const date = new Date().toLocaleDateString("fa-IR");
  return (
    <div className="animate-pop rounded-3xl border-2 border-honey/50 bg-gradient-to-br from-honey/15 to-teal/15 p-6 text-center backdrop-blur">
      <p className="text-3xl">🎓</p>
      <p className="mt-2 text-xs text-muted">گواهینامه پایان دوره</p>
      <h2 className="mt-1 text-lg font-bold text-ink">{name}</h2>
      <p className="mt-2 text-sm leading-7 text-ink">
        مسیر «مبانی دیجیتال مارکتینگ» را با موفقیت به پایان رساند.
      </p>
      <p className="mt-3 text-xs text-muted">دانشگاه دیجیتال · {date}</p>
      <p className="mt-4 text-[11px] text-teal-600">
        می‌تونی این دستاورد رو توی LinkedIn به اشتراک بگذاری.
      </p>
    </div>
  );
}
