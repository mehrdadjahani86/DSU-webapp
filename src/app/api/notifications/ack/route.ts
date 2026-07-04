import { ackNotifications } from "@/lib/jobs";

export async function POST(request: Request) {
  try {
    const { userId, ids } = (await request.json()) as {
      userId: string;
      ids: string[];
    };
    if (!userId || !Array.isArray(ids))
      return Response.json({ error: "ورودی نامعتبر" }, { status: 400 });
    await ackNotifications(userId, ids);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "خطا" },
      { status: 500 },
    );
  }
}
