import { pregenerateQuiz } from "@/lib/engine";
import { runBackgroundJob } from "@/lib/jobs";

export async function POST(request: Request) {
  try {
    const { userId, stageId, lessonId } = (await request.json()) as {
      userId: string;
      stageId: string;
      lessonId: string;
    };
    if (!userId || !stageId || !lessonId)
      return Response.json({ error: "ورودی نامعتبر" }, { status: 400 });

    runBackgroundJob("quiz-pregen", () =>
      pregenerateQuiz(userId, stageId, lessonId),
    );
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "خطا" },
      { status: 500 },
    );
  }
}
