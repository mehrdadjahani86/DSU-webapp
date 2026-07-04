"use client";

import { useCallback, useEffect, useState } from "react";
import type { Certificate, CourseChapter, CourseTopic } from "@/lib/types";
import IconUpload from "@/components/IconUpload";
import { Loading, PrimaryButton } from "@/components/ui";

type View =
  | { level: "topics" }
  | { level: "certs"; topicId: string }
  | { level: "cert"; topicId: string; certId: string };

export default function CoursesTab() {
  const [courses, setCourses] = useState<CourseTopic[] | null>(null);
  const [view, setView] = useState<View>({ level: "topics" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/courses");
    const data = await res.json();
    setCourses(data.courses || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!courses) return;
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/courses", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courses }),
    });
    setSaving(false);
    setMsg(res.ok ? "ذخیره شد ✓" : "خطا");
  };

  const postAction = async (body: Record<string, unknown>) => {
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/admin/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setSaving(false);
    if (res.ok) {
      const data = await res.json();
      setCourses(data.courses);
      setMsg("انجام شد ✓");
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg((data as { error?: string }).error || "خطا");
    }
  };

  if (!courses) return <Loading />;

  const selectedTopic =
    view.level !== "topics"
      ? courses.find((t) => t.id === view.topicId)
      : undefined;
  const selectedCert =
    view.level === "cert" && selectedTopic
      ? selectedTopic.certificates.find((c) => c.id === view.certId)
      : undefined;

  const updateTopic = (topicId: string, patch: Partial<CourseTopic>) =>
    setCourses((c) =>
      c!.map((t) => (t.id === topicId ? { ...t, ...patch } : t)),
    );

  const updateCert = (
    topicId: string,
    certId: string,
    patch: Partial<Certificate>,
  ) =>
    setCourses((c) =>
      c!.map((t) =>
        t.id === topicId
          ? {
              ...t,
              certificates: t.certificates.map((cert) =>
                cert.id === certId ? { ...cert, ...patch } : cert,
              ),
            }
          : t,
      ),
    );

  const updateChapter = (
    topicId: string,
    certId: string,
    chapterId: string,
    patch: Partial<CourseChapter>,
  ) =>
    setCourses((c) =>
      c!.map((t) =>
        t.id === topicId
          ? {
              ...t,
              certificates: t.certificates.map((cert) =>
                cert.id === certId
                  ? {
                      ...cert,
                      chapters: cert.chapters.map((ch) =>
                        ch.id === chapterId ? { ...ch, ...patch } : ch,
                      ),
                    }
                  : cert,
              ),
            }
          : t,
      ),
    );

  return (
    <div className="flex flex-col gap-4">
      {view.level !== "topics" && (
        <button
          type="button"
          onClick={() =>
            setView(
              view.level === "cert"
                ? { level: "certs", topicId: view.topicId }
                : { level: "topics" },
            )
          }
          className="text-sm text-teal-600 underline"
        >
          ← بازگشت
        </button>
      )}

      {view.level === "topics" && (
        <>
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">موضوعات</h2>
            <button
              type="button"
              onClick={() =>
                void postAction({ action: "addTopic", data: { title: "موضوع جدید" } })
              }
              className="text-sm font-semibold text-teal-600"
            >
              + موضوع
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((topic) => (
              <div key={topic.id} className="glass rounded-2xl p-4">
                <input
                  value={topic.title}
                  onChange={(e) =>
                    updateTopic(topic.id, { title: e.target.value })
                  }
                  className="field w-full p-2 text-sm font-semibold"
                />
                <textarea
                  value={topic.description}
                  onChange={(e) =>
                    updateTopic(topic.id, { description: e.target.value })
                  }
                  rows={2}
                  className="field mt-2 w-full resize-none p-2 text-xs"
                />
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setView({ level: "certs", topicId: topic.id })
                    }
                    className="flex-1 rounded-xl bg-teal/15 py-2 text-xs font-semibold text-teal-600"
                  >
                    سرتیفیکیت‌ها ({topic.certificates.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("موضوع حذف شود؟")) {
                        void postAction({ action: "deleteTopic", topicId: topic.id });
                        setView({ level: "topics" });
                      }
                    }}
                    className="rounded-xl px-3 py-2 text-xs text-honey-600"
                  >
                    حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {view.level === "certs" && selectedTopic && (
        <>
          <h2 className="text-lg font-bold text-ink">
            سرتیفیکیت‌های «{selectedTopic.title}»
          </h2>
          <button
            type="button"
            onClick={() =>
              void postAction({
                action: "addCertificate",
                topicId: selectedTopic.id,
                data: { title: "سرتیفیکیت جدید" },
              })
            }
            className="text-sm font-semibold text-teal-600"
          >
            + سرتیفیکیت
          </button>
          <div className="grid gap-3 sm:grid-cols-2">
            {selectedTopic.certificates.map((cert) => (
              <button
                key={cert.id}
                type="button"
                onClick={() =>
                  setView({
                    level: "cert",
                    topicId: selectedTopic.id,
                    certId: cert.id,
                  })
                }
                className="glass flex items-center gap-3 rounded-2xl p-4 text-right transition hover:ring-2 hover:ring-teal/30"
              >
                {cert.icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cert.icon}
                    alt=""
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                ) : (
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal/15 text-teal-600">
                    📜
                  </span>
                )}
                <div className="flex-1">
                  <p className="font-semibold text-ink">{cert.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {cert.chapters.length} سرفصل
                  </p>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      {view.level === "cert" && selectedTopic && selectedCert && (
        <>
          <h2 className="text-lg font-bold text-ink">ویرایش سرتیفیکیت</h2>
          <div className="glass rounded-2xl p-4">
            <IconUpload
              label="آیکون سرتیفیکیت"
              value={selectedCert.icon}
              onChange={(icon) =>
                updateCert(selectedTopic.id, selectedCert.id, { icon })
              }
            />
            <label className="mt-4 block text-xs font-semibold text-ink">
              عنوان
              <input
                value={selectedCert.title}
                onChange={(e) =>
                  updateCert(selectedTopic.id, selectedCert.id, {
                    title: e.target.value,
                  })
                }
                className="field mt-1 w-full p-2.5 text-sm"
              />
            </label>
            <label className="mt-3 block text-xs font-semibold text-ink">
              توضیح
              <textarea
                value={selectedCert.description}
                onChange={(e) =>
                  updateCert(selectedTopic.id, selectedCert.id, {
                    description: e.target.value,
                  })
                }
                rows={3}
                className="field mt-1 w-full resize-none p-2.5 text-xs"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                if (confirm("سرتیفیکیت حذف شود؟")) {
                  void postAction({
                    action: "deleteCertificate",
                    topicId: selectedTopic.id,
                    certificateId: selectedCert.id,
                  });
                  setView({ level: "certs", topicId: selectedTopic.id });
                }
              }}
              className="mt-4 text-xs text-honey-600"
            >
              حذف سرتیفیکیت
            </button>
          </div>

          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-ink">سرفصل‌ها</h3>
            <button
              type="button"
              onClick={() =>
                void postAction({
                  action: "addChapter",
                  topicId: selectedTopic.id,
                  certificateId: selectedCert.id,
                })
              }
              className="text-sm font-semibold text-teal-600"
            >
              + سرفصل
            </button>
          </div>

          <div className="flex flex-col gap-3">
            {selectedCert.chapters.map((ch) => (
              <div key={ch.id} className="glass rounded-2xl p-4">
                <div className="flex flex-wrap items-start gap-4">
                  <IconUpload
                    label={`آیکون سرفصل ${ch.order}`}
                    value={ch.icon}
                    onChange={(icon) =>
                      updateChapter(
                        selectedTopic.id,
                        selectedCert.id,
                        ch.id,
                        { icon },
                      )
                    }
                  />
                  <div className="min-w-0 flex-1">
                    <input
                      value={ch.title}
                      onChange={(e) =>
                        updateChapter(
                          selectedTopic.id,
                          selectedCert.id,
                          ch.id,
                          { title: e.target.value },
                        )
                      }
                      className="field w-full p-2.5 text-sm"
                      placeholder="عنوان سرفصل"
                    />
                    <textarea
                      value={ch.topics}
                      onChange={(e) =>
                        updateChapter(
                          selectedTopic.id,
                          selectedCert.id,
                          ch.id,
                          { topics: e.target.value },
                        )
                      }
                      rows={4}
                      className="field mt-2 w-full resize-none p-2.5 text-xs leading-6"
                      placeholder="موضوعات سرفصل"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm("سرفصل حذف شود؟")) {
                          void postAction({
                            action: "deleteChapter",
                            topicId: selectedTopic.id,
                            certificateId: selectedCert.id,
                            chapterId: ch.id,
                          });
                        }
                      }}
                      className="mt-2 text-xs text-honey-600"
                    >
                      حذف سرفصل
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {msg && <p className="text-center text-sm text-teal-600">{msg}</p>}
      <PrimaryButton onClick={save} disabled={saving}>
        {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
      </PrimaryButton>
    </div>
  );
}
