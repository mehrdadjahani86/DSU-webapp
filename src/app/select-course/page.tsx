"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCourses, getUserId, selectCourse } from "@/lib/client";
import type { Certificate, CourseTopic } from "@/lib/types";
import { ErrorBox, Loading, PrimaryButton } from "@/components/ui";

export default function SelectCoursePage() {
  const router = useRouter();
  const [courses, setCourses] = useState<CourseTopic[] | null>(null);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [certificateId, setCertificateId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const userId = getUserId();
    if (!userId) {
      router.replace("/onboarding");
      return;
    }
    getCourses()
      .then((d) => setCourses(d.courses))
      .catch((e) => setError(e.message));
  }, [router]);

  const selectedTopic = courses?.find((t) => t.id === topicId);
  const certificates = selectedTopic?.certificates ?? [];

  const submit = async () => {
    const userId = getUserId();
    if (!userId || !topicId || !certificateId) return;
    setSubmitting(true);
    setError(null);
    try {
      await selectCourse(userId, topicId, certificateId);
      router.push("/diagnostic");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
      setSubmitting(false);
    }
  };

  if (error && !courses) return <ErrorBox message={error} onRetry={() => location.reload()} />;
  if (!courses) return <Loading text="در حال بارگذاری دوره‌ها..." />;

  return (
    <div className="flex min-h-[80dvh] flex-col gap-6 pt-6">
      <header>
        <h1 className="text-xl font-bold text-ink">انتخاب مسیر یادگیری</h1>
        <p className="mt-1 text-sm text-muted">
          موضوع و سرتیفیکیت مورد نظرت رو انتخاب کن تا مسیر اختصاصی‌ات ساخته بشه.
        </p>
      </header>

      <section>
        <p className="mb-3 text-sm font-semibold text-ink">۱. موضوع</p>
        <div className="flex flex-col gap-2">
          {courses.map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setTopicId(t.id);
                setCertificateId(null);
              }}
              className={`glass rounded-2xl p-4 text-right transition ${
                topicId === t.id ? "ring-2 ring-honey/60" : ""
              }`}
            >
              <p className="font-semibold text-ink">{t.title}</p>
              <p className="mt-1 text-xs text-muted">{t.description}</p>
            </button>
          ))}
        </div>
      </section>

      {selectedTopic && (
        <section className="animate-in">
          <p className="mb-3 text-sm font-semibold text-ink">۲. سرتیفیکیت</p>
          <div className="flex flex-col gap-2">
            {certificates.map((c) => (
              <CertCard
                key={c.id}
                cert={c}
                active={certificateId === c.id}
                onSelect={() => setCertificateId(c.id)}
              />
            ))}
          </div>
        </section>
      )}

      {error && <p className="text-center text-sm text-honey-600">{error}</p>}

      <PrimaryButton
        onClick={submit}
        disabled={!topicId || !certificateId || submitting}
      >
        {submitting ? "در حال ثبت..." : "ادامه به آزمون تشخیصی"}
      </PrimaryButton>
    </div>
  );
}

function CertCard({
  cert,
  active,
  onSelect,
}: {
  cert: Certificate;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      onClick={onSelect}
      className={`glass rounded-2xl p-4 text-right transition ${
        active ? "glow-honey ring-2 ring-honey/60" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        {cert.icon ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cert.icon}
            alt=""
            className="h-10 w-10 shrink-0 rounded-xl object-cover"
          />
        ) : null}
        <div className="flex-1">
          <p className="text-sm font-semibold text-ink">{cert.title}</p>
          <p className="mt-1 text-xs text-muted">{cert.description}</p>
          <p className="mt-2 text-[11px] text-teal-600">
            {cert.chapters.length} سرفصل
          </p>
        </div>
      </div>
    </button>
  );
}
