import { getDB } from "@/lib/db";
import { selectCertificate } from "@/lib/engine";

export async function GET() {
  const db = await getDB();
  return Response.json({ courses: db.courses });
}

export async function POST(request: Request) {
  try {
    const { userId, topicId, certificateId } = (await request.json()) as {
      userId: string;
      topicId: string;
      certificateId: string;
    };
    if (!userId || !topicId || !certificateId) {
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
    }
    const user = await selectCertificate(userId, topicId, certificateId);
    return Response.json({ user });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "خطا" },
      { status: 400 },
    );
  }
}
