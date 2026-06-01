import { submitQuiz } from "@/lib/engine";
import { AIError } from "@/lib/ai";
import type { QuizAttempt } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { userId, attempt } = (await request.json()) as {
      userId: string;
      attempt: QuizAttempt;
    };
    if (!userId || !attempt)
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
    const result = await submitQuiz(userId, attempt);
    return Response.json(result);
  } catch (err) {
    const status = err instanceof AIError && err.status ? err.status : 500;
    return Response.json(
      { error: err instanceof Error ? err.message : "خطای ناشناخته" },
      { status },
    );
  }
}
