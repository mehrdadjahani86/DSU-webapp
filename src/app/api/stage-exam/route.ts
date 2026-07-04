import { generateStageExam, submitStageExam } from "@/lib/engine";
import { AIError } from "@/lib/ai";
import { RateLimitError, assertAiRateLimit } from "@/lib/rate-limit";
import { canAccess } from "@/lib/access";
import { getStore } from "@/lib/store";
import type { StageExamAttempt } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, stageId, action } = body as {
      userId: string;
      stageId: string;
      action?: string;
    };

    if (!userId || !stageId) {
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
    }

    if (action === "submit") {
      const { attempt } = body as { attempt: StageExamAttempt };
      if (!attempt) {
        return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
      }
      const user = await submitStageExam(userId, attempt);
      return Response.json({ user });
    }

    // Access control (no-op when billing disabled).
    const user = await getStore().getUser(userId);
    const stage = user?.roadmap?.stages.find((s) => s.id === stageId);
    if (!canAccess(user, { type: "stage_exam", stageOrder: stage?.order ?? 1 })) {
      return Response.json({ error: "برای ادامه، اشتراک فعال لازم است." }, { status: 403 });
    }

    await assertAiRateLimit(userId, "stage-exam");

    const quiz = await generateStageExam(userId, stageId);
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
