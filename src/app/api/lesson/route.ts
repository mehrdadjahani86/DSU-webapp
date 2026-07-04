import { getOrGenerateLesson } from "@/lib/engine";
import { AIError } from "@/lib/ai";
import { RateLimitError, assertAiRateLimit } from "@/lib/rate-limit";
import { canAccess } from "@/lib/access";
import { getStore } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const { userId, stageId, lessonId } = (await request.json()) as {
      userId: string;
      stageId: string;
      lessonId: string;
    };
    if (!userId || !stageId || !lessonId)
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });

    // Access control (no-op when billing disabled).
    const user = await getStore().getUser(userId);
    const stage = user?.roadmap?.stages.find((s) => s.id === stageId);
    if (!canAccess(user, { type: "lesson", stageOrder: stage?.order ?? 1 })) {
      return Response.json({ error: "برای ادامه، اشتراک فعال لازم است." }, { status: 403 });
    }

    await assertAiRateLimit(userId, "lesson");

    const content = await getOrGenerateLesson(userId, stageId, lessonId);
    return Response.json({ content });
  } catch (err) {
    if (err instanceof RateLimitError)
      return Response.json({ error: err.message }, { status: 429 });
    const status = err instanceof AIError && err.status ? err.status : 500;
    return Response.json(
      { error: err instanceof Error ? err.message : "خطای ناشناخته" },
      { status },
    );
  }
}
