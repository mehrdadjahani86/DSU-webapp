import { completeDiagnostic } from "@/lib/engine";
import { AIError } from "@/lib/ai";
import type { DiagnosticResult } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { userId, diagnostic } = (await request.json()) as {
      userId: string;
      diagnostic: DiagnosticResult;
    };
    if (!userId || !diagnostic)
      return Response.json({ error: "ورودی نامعتبر است." }, { status: 400 });
    const user = await completeDiagnostic(userId, diagnostic);
    return Response.json({ user });
  } catch (err) {
    const status = err instanceof AIError && err.status ? err.status : 500;
    return Response.json(
      { error: err instanceof Error ? err.message : "خطای ناشناخته" },
      { status },
    );
  }
}
