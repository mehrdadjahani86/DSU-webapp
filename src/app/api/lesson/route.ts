import { getOrGenerateLesson } from "@/lib/engine";
import { AIError } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const { userId, stageId, lessonId } = (await request.json()) as {
      userId: string;
      stageId: string;
      lessonId: string;
    };
    if (!userId || !stageId || !lessonId)
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
    const content = await getOrGenerateLesson(userId, stageId, lessonId);
    return Response.json({ content });
  } catch (err) {
    const status = err instanceof AIError && err.status ? err.status : 500;
    return Response.json(
      { error: err instanceof Error ? err.message : "خطای ناشناخته" },
      { status },
    );
  }
}
