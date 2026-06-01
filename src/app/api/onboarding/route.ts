import { getDB } from "@/lib/db";
import { createUser } from "@/lib/engine";

export async function GET() {
  const db = await getDB();
  const version = db.config.activeOnboardingVersion;
  const set =
    db.onboardingQuestionSets.find((s) => s.version === version) ||
    db.onboardingQuestionSets[db.onboardingQuestionSets.length - 1];
  return Response.json({ version: set.version, questions: set.questions });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      answers: Record<string, string>;
      version: number;
    };
    if (!body.answers || typeof body.answers !== "object") {
      return Response.json({ error: "پاسخ‌ها نامعتبر است." }, { status: 400 });
    }
    const user = await createUser(body.answers, body.version || 1);
    return Response.json({ user });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "خطای ناشناخته" },
      { status: 500 },
    );
  }
}
