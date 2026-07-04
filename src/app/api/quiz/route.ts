import { generateQuiz } from "@/lib/engine";
import { AIError } from "@/lib/ai";
import { RateLimitError, assertAiRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const { userId, stageId, lessonId } = (await request.json()) as {
      userId: string;
      stageId: string;
      lessonId: string;
    };
    if (!userId || !stageId || !lessonId)
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });

    await assertAiRateLimit(userId, "quiz");

    const quiz = await generateQuiz(userId, stageId, lessonId);
    return Response.json({ quiz });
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
