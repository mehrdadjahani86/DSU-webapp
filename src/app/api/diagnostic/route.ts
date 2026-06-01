import { generateDiagnostic } from "@/lib/engine";
import { AIError } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const { userId } = (await request.json()) as { userId: string };
    if (!userId) return Response.json({ error: "userId لازم است." }, { status: 400 });
    const questions = await generateDiagnostic(userId);
    return Response.json({ questions });
  } catch (err) {
    const status = err instanceof AIError && err.status ? err.status : 500;
    return Response.json(
      { error: err instanceof Error ? err.message : "خطای ناشناخته" },
      { status },
    );
  }
}
