import { getDB, mutate } from "@/lib/db";
import { requireAdmin } from "@/lib/admin";
import type { Certificate, CourseChapter, CourseTopic } from "@/lib/types";
import { newId } from "@/lib/util";

export async function GET() {
  const err = await requireAdmin();
  if (err) return err;
  const db = await getDB();
  return Response.json({ courses: db.courses });
}

export async function PUT(request: Request) {
  const err = await requireAdmin();
  if (err) return err;
  try {
    const { courses } = (await request.json()) as { courses: CourseTopic[] };
    if (!courses?.length) {
      return Response.json({ error: "داده نامعتبر" }, { status: 400 });
    }
    await mutate((db) => {
      db.courses = courses;
    });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "خطا" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const err = await requireAdmin();
  if (err) return err;
  try {
    const body = await request.json();
    const { action, topicId, certificateId, chapterId, data } = body as {
      action: string;
      topicId?: string;
      certificateId?: string;
      chapterId?: string;
      data?: Partial<CourseTopic & Certificate & CourseChapter>;
    };

    await mutate((db) => {
      if (action === "addTopic") {
        db.courses.push({
          id: newId("topic"),
          title: data?.title || "موضوع جدید",
          description: data?.description || "",
          certificates: [],
        });
        return;
      }

      const topic = db.courses.find((t) => t.id === topicId);
      if (!topic) throw new Error("موضوع یافت نشد.");

      if (action === "deleteTopic") {
        db.courses = db.courses.filter((t) => t.id !== topicId);
        return;
      }

      if (action === "addCertificate") {
        topic.certificates.push({
          id: newId("cert"),
          topicId: topic.id,
          title: data?.title || "سرتیفیکیت جدید",
          description: data?.description || "",
          chapters: [],
        });
        return;
      }

      const cert = topic.certificates.find((c) => c.id === certificateId);

      if (action === "deleteCertificate" && certificateId) {
        if (!cert) throw new Error("سرتیفیکیت یافت نشد.");
        topic.certificates = topic.certificates.filter((c) => c.id !== certificateId);
        return;
      }

      if (!cert) throw new Error("سرتیفیکیت یافت نشد.");

      if (action === "addChapter") {
        cert.chapters.push({
          id: newId("ch"),
          order: cert.chapters.length + 1,
          title: data?.title || "سرفصل جدید",
          topics: data?.topics || "",
        });
        return;
      }

      if (action === "updateChapter" && chapterId) {
        const ch = cert.chapters.find((c) => c.id === chapterId);
        if (!ch) throw new Error("سرفصل یافت نشد.");
        if (data?.title) ch.title = data.title;
        if (data?.topics !== undefined) ch.topics = data.topics;
        if (data?.order) ch.order = data.order;
        if (data && "icon" in data) ch.icon = data.icon as string | undefined;
        return;
      }

      if (action === "deleteChapter" && chapterId) {
        const chIdx = cert.chapters.findIndex((ch) => ch.id === chapterId);
        if (chIdx === -1) throw new Error("سرفصل یافت نشد.");
        cert.chapters.splice(chIdx, 1);
        cert.chapters.forEach((ch, i) => {
          ch.order = i + 1;
        });
        return;
      }
    });

    const db = await getDB();
    return Response.json({ courses: db.courses });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "خطا" },
      { status: 400 },
    );
  }
}
