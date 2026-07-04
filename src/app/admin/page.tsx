"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  AppConfig,
  OnboardingQuestion,
  OnboardingQuestionSet,
  Profile,
  User,
} from "@/lib/types";
import { Loading, PrimaryButton, Spinner } from "@/components/ui";
import CoursesTab from "@/components/admin/CoursesTab";
import IconUpload from "@/components/IconUpload";

type Tab = "users" | "config" | "onboarding" | "courses";

export default function AdminPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("users");

  const check = useCallback(async () => {
    const res = await fetch("/api/admin/config");
    setAuthed(res.ok);
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  if (authed === null) return <Loading text="بررسی دسترسی..." />;
  if (!authed) return <Login onSuccess={() => setAuthed(true)} />;

  return (
    <div className="flex flex-col gap-4 pt-2">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-ink">پنل مدیریت</h1>
        <button
          onClick={async () => {
            await fetch("/api/admin/login", { method: "DELETE" });
            setAuthed(false);
          }}
          className="text-xs text-muted underline"
        >
          خروج
        </button>
      </header>

      <div className="glass flex rounded-2xl p-1 text-sm">
        {(
          [
            ["users", "کاربران"],
            ["courses", "دوره‌ها"],
            ["config", "تنظیمات"],
            ["onboarding", "آنبوردینگ"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 rounded-xl px-2 py-2 transition ${
              tab === key ? "btn-primary font-semibold" : "text-muted"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "users" && <UsersTab />}
      {tab === "courses" && <CoursesTab />}
      {tab === "config" && <ConfigTab />}
      {tab === "onboarding" && <OnboardingTab />}
    </div>
  );
}

function Login({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (res.ok) onSuccess();
    else setError("رمز عبور اشتباه است.");
  };

  return (
    <div className="flex min-h-[70dvh] flex-col justify-center gap-4">
      <div className="glass-strong rounded-3xl p-6">
        <h1 className="text-lg font-bold text-ink">ورود به پنل مدیریت</h1>
        <p className="mt-1 text-xs text-muted">رمز عبور را وارد کنید.</p>
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="رمز عبور"
          className="field mt-4 w-full p-3.5 text-sm"
        />
        {error && <p className="mt-2 text-xs text-honey-600">{error}</p>}
        <PrimaryButton className="mt-4" onClick={submit} disabled={busy}>
          {busy ? "در حال ورود..." : "ورود"}
        </PrimaryButton>
      </div>
    </div>
  );
}

// ---------------- Users ----------------
interface UserSummary {
  id: string;
  callName: string;
  createdAt: string;
  level: string | null;
  tagCount: number;
  hasRoadmap: boolean;
  xp: number;
  streak: number;
}

function UsersTab() {
  const [users, setUsers] = useState<UserSummary[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/users");
    const data = await res.json();
    setUsers(data.users || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (selected)
    return (
      <UserEditor
        id={selected}
        onBack={() => {
          setSelected(null);
          load();
        }}
      />
    );

  if (!users) return <Loading />;
  if (users.length === 0)
    return (
      <p className="glass rounded-2xl p-5 text-center text-sm text-muted">
        هنوز کاربری ثبت نشده.
      </p>
    );

  return (
    <div className="flex flex-col gap-2">
      {users.map((u) => (
        <button
          key={u.id}
          onClick={() => setSelected(u.id)}
          className="glass flex items-center justify-between rounded-2xl p-4 text-right"
        >
          <div>
            <p className="text-sm font-semibold text-ink">{u.callName}</p>
            <p className="text-[11px] text-muted">
              {u.level ?? "بدون پروفایل"} · {u.tagCount} تگ · {u.xp} امتیاز
            </p>
          </div>
          <span className="text-xs text-honey-600">ویرایش ‹</span>
        </button>
      ))}
    </div>
  );
}

function UserEditor({ id, onBack }: { id: string; onBack: () => void }) {
  const [user, setUser] = useState<User | null>(null);
  const [callName, setCallName] = useState("");
  const [tags, setTags] = useState("");
  const [strengths, setStrengths] = useState("");
  const [weaknesses, setWeaknesses] = useState("");
  const [summary, setSummary] = useState("");
  const [level, setLevel] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/admin/users/${id}`)
      .then((r) => r.json())
      .then((d) => {
        const u: User = d.user;
        setUser(u);
        setCallName(u.callName);
        setTags((u.profile?.tags ?? []).join("\n"));
        setStrengths((u.profile?.strengths ?? []).join("\n"));
        setWeaknesses((u.profile?.weaknesses ?? []).join("\n"));
        setSummary(u.profile?.summary ?? "");
        setLevel(u.profile?.level ?? "مبتدی");
      });
  }, [id]);

  if (!user) return <Loading />;

  const lines = (s: string) =>
    s
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);

  const save = async () => {
    setSaving(true);
    setMsg(null);
    const profile: Partial<Profile> = {
      tags: lines(tags),
      strengths: lines(strengths),
      weaknesses: lines(weaknesses),
      summary,
      level,
    };
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ callName, profile }),
    });
    setSaving(false);
    setMsg(res.ok ? "ذخیره شد ✓" : "خطا در ذخیره");
  };

  const remove = async () => {
    if (!confirm("این کاربر حذف شود؟")) return;
    await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    onBack();
  };

  return (
    <div className="flex flex-col gap-4">
      <button onClick={onBack} className="text-sm text-muted">
        › بازگشت به لیست
      </button>

      <Field label="اسمی که صدا می‌زنیم">
        <input
          value={callName}
          onChange={(e) => setCallName(e.target.value)}
          className="field w-full p-3 text-sm"
        />
      </Field>
      <Field label="سطح">
        <input
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          className="field w-full p-3 text-sm"
        />
      </Field>
      <Field label="تگ‌ها (هر خط یک تگ)">
        <textarea
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          rows={5}
          className="field w-full resize-none p-3 text-sm"
        />
      </Field>
      <Field label="نقاط قوت (هر خط یک مورد)">
        <textarea
          value={strengths}
          onChange={(e) => setStrengths(e.target.value)}
          rows={3}
          className="field w-full resize-none p-3 text-sm"
        />
      </Field>
      <Field label="نقاط ضعف (هر خط یک مورد)">
        <textarea
          value={weaknesses}
          onChange={(e) => setWeaknesses(e.target.value)}
          rows={3}
          className="field w-full resize-none p-3 text-sm"
        />
      </Field>
      <Field label="خلاصه پروفایل">
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          rows={3}
          className="field w-full resize-none p-3 text-sm"
        />
      </Field>

      {msg && <p className="text-center text-sm text-teal-600">{msg}</p>}
      <PrimaryButton onClick={save} disabled={saving}>
        {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
      </PrimaryButton>
      <button
        onClick={remove}
        className="rounded-2xl border border-honey/40 px-5 py-2.5 text-sm text-honey-600"
      >
        حذف کاربر
      </button>
    </div>
  );
}

// ---------------- Config ----------------
const PROMPT_LABELS: Record<string, string> = {
  profile: "پرامپت ساخت پروفایل",
  roadmap: "پرامپت ساخت نقشه راه",
  diagnostic: "پرامپت آزمون تشخیصی",
  lesson: "پرامپت میکروکلاس",
  quiz: "پرامپت کوییز",
  quizReview: "پرامپت به‌روزرسانی پروفایل",
  stageExam: "پرامپت آزمون پایان سرفصل",
};

function ConfigTab() {
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/config")
      .then((r) => r.json())
      .then((d) => setConfig(d.config));
  }, []);

  if (!config) return <Loading />;

  const save = async () => {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: config.model,
        topics: config.topics,
        prompts: config.prompts,
        appIcon: config.appIcon,
      }),
    });
    setSaving(false);
    setMsg(res.ok ? "ذخیره شد ✓" : "خطا در ذخیره");
  };

  return (
    <div className="flex flex-col gap-4">
      <IconUpload
        label="آیکون اپ"
        value={config.appIcon}
        onChange={(appIcon) => setConfig({ ...config, appIcon })}
      />
      <Field label="مدل هوش مصنوعی">
        <input
          value={config.model}
          onChange={(e) => setConfig({ ...config, model: e.target.value })}
          dir="ltr"
          className="field w-full p-3 text-left text-sm"
        />
      </Field>
      <Field label="موضوعات (هر خط یک موضوع)">
        <textarea
          value={config.topics.join("\n")}
          onChange={(e) =>
            setConfig({
              ...config,
              topics: e.target.value
                .split("\n")
                .map((x) => x.trim())
                .filter(Boolean),
            })
          }
          rows={4}
          className="field w-full resize-none p-3 text-sm"
        />
      </Field>

      <p className="mt-2 text-sm font-semibold text-ink">قالب پرامپت‌ها</p>
      <p className="-mt-2 text-xs text-muted">
        می‌توانید از متغیرهایی مثل {"{{profile}}"}، {"{{callName}}"}،{" "}
        {"{{onboarding}}"}، {"{{topics}}"} و … استفاده کنید.
      </p>
      {(Object.keys(PROMPT_LABELS) as (keyof typeof config.prompts)[]).map(
        (key) => (
          <Field key={key} label={PROMPT_LABELS[key]}>
            <textarea
              value={config.prompts[key]}
              onChange={(e) =>
                setConfig({
                  ...config,
                  prompts: { ...config.prompts, [key]: e.target.value },
                })
              }
              rows={6}
              className="field w-full resize-none p-3 text-xs leading-6"
            />
          </Field>
        ),
      )}

      {msg && <p className="text-center text-sm text-teal-600">{msg}</p>}
      <PrimaryButton onClick={save} disabled={saving}>
        {saving ? "در حال ذخیره..." : "ذخیره تنظیمات"}
      </PrimaryButton>
    </div>
  );
}

// ---------------- Onboarding ----------------
function OnboardingTab() {
  const [sets, setSets] = useState<OnboardingQuestionSet[] | null>(null);
  const [activeVersion, setActiveVersion] = useState<number>(1);
  const [draft, setDraft] = useState<OnboardingQuestion[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/onboarding");
    const data = await res.json();
    setSets(data.sets);
    setActiveVersion(data.activeVersion);
    const active =
      data.sets.find(
        (s: OnboardingQuestionSet) => s.version === data.activeVersion,
      ) || data.sets[data.sets.length - 1];
    setDraft(active ? structuredClone(active.questions) : []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!sets) return <Loading />;

  const updateQ = (i: number, patch: Partial<OnboardingQuestion>) =>
    setDraft((d) => d.map((q, j) => (j === i ? { ...q, ...patch } : q)));

  const addQ = () =>
    setDraft((d) => [
      ...d,
      { id: "", key: `field_${d.length}`, label: "", placeholder: "" },
    ]);

  const removeQ = (i: number) =>
    setDraft((d) => d.filter((_, j) => j !== i));

  const publish = async () => {
    if (draft.some((q) => !q.label.trim() || !q.key.trim())) {
      setMsg("هر سؤال باید «متن» و «کلید» داشته باشد.");
      return;
    }
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/onboarding", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questions: draft }),
    });
    setSaving(false);
    if (res.ok) {
      setMsg("نسخه جدید ساخته و فعال شد ✓");
      load();
    } else setMsg("خطا در ذخیره");
  };

  const switchVersion = async (version: number) => {
    await fetch("/api/admin/onboarding", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version }),
    });
    load();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="glass rounded-2xl p-4 text-sm">
        <p className="font-semibold text-ink">
          نسخه فعال: {activeVersion}
        </p>
        <p className="mt-1 text-xs leading-6 text-muted">
          با ساخت نسخه جدید، سؤالات تغییر می‌کنند ولی پاسخ کاربران قبلی روی همان
          نسخه قبلی معتبر می‌ماند.
        </p>
        {sets.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {sets.map((s) => (
              <button
                key={s.version}
                onClick={() => switchVersion(s.version)}
                className={`rounded-full px-3 py-1 text-xs ${
                  s.version === activeVersion
                    ? "btn-primary font-semibold"
                    : "bg-teal/15 text-teal-600"
                }`}
              >
                نسخه {s.version}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="text-sm font-semibold text-ink">
        ویرایش سؤال‌ها (برای نسخه جدید)
      </p>
      {draft.map((q, i) => (
        <div key={i} className="glass flex flex-col gap-2 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">سؤال {i + 1}</span>
            <button
              onClick={() => removeQ(i)}
              className="text-xs text-honey-600"
            >
              حذف
            </button>
          </div>
          <input
            value={q.label}
            onChange={(e) => updateQ(i, { label: e.target.value })}
            placeholder="متن سؤال (خودمونی)"
            className="field w-full p-2.5 text-sm"
          />
          <div className="flex gap-2">
            <input
              value={q.key}
              onChange={(e) => updateQ(i, { key: e.target.value })}
              placeholder="کلید (انگلیسی)"
              dir="ltr"
              className="field w-1/2 p-2.5 text-left text-xs"
            />
            <input
              value={q.placeholder || ""}
              onChange={(e) => updateQ(i, { placeholder: e.target.value })}
              placeholder="راهنما"
              className="field w-1/2 p-2.5 text-xs"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={!!q.multiline}
              onChange={(e) => updateQ(i, { multiline: e.target.checked })}
            />
            پاسخ چندخطی
          </label>
        </div>
      ))}

      <button
        onClick={addQ}
        className="glass rounded-2xl py-3 text-sm font-semibold text-teal-600"
      >
        + افزودن سؤال
      </button>

      {msg && <p className="text-center text-sm text-teal-600">{msg}</p>}
      <PrimaryButton onClick={publish} disabled={saving}>
        {saving ? (
          <Spinner className="h-5 w-5" />
        ) : (
          "ساخت و فعال‌سازی نسخه جدید"
        )}
      </PrimaryButton>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-ink">{label}</label>
      {children}
    </div>
  );
}

// ---------------- Courses ----------------
// CoursesTab lives in @/components/admin/CoursesTab.tsx
