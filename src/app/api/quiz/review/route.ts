import { reviewQuizProfile } from "@/lib/engine";

export async function POST(request: Request) {
  try {
    const { userId, attempt } = (await request.json()) as {
      userId: string;
      attempt: import("@/lib/types").QuizAttempt;
    };
    if (!userId || !attempt)
      return Response.json({ error: "ورودی نامعتبر" }, { status: 400 });

    await reviewQuizProfile(userId, attempt);
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "خطا" },
      { status: 500 },
    );
  }
}
