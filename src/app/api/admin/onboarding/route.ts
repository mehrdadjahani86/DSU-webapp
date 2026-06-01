import { getDB, mutate } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import type { OnboardingQuestion } from "@/lib/types";

export async function GET() {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const db = await getDB();
  return Response.json({
    sets: db.onboardingQuestionSets,
    activeVersion: db.config.activeOnboardingVersion,
  });
}

// Create a new versioned question set and make it active.
export async function POST(request: Request) {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const { questions } = (await request.json()) as {
    questions: OnboardingQuestion[];
  };
  if (!Array.isArray(questions) || questions.length === 0)
    return Response.json({ error: "حداقل یک سؤال لازم است." }, { status: 400 });

  const result = await mutate((db) => {
    const nextVersion =
      Math.max(0, ...db.onboardingQuestionSets.map((s) => s.version)) + 1;
    const set = {
      version: nextVersion,
      createdAt: new Date().toISOString(),
      questions: questions.map((q, i) => ({
        id: q.id || `q_${nextVersion}_${i}`,
        key: q.key || `field_${i}`,
        label: q.label,
        placeholder: q.placeholder,
        multiline: q.multiline,
      })),
    };
    db.onboardingQuestionSets.push(set);
    db.config.activeOnboardingVersion = nextVersion;
    return { set, activeVersion: nextVersion };
  });
  return Response.json(result);
}

// Switch the active version without creating a new set.
export async function PUT(request: Request) {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const { version } = (await request.json()) as { version: number };
  const result = await mutate((db) => {
    const exists = db.onboardingQuestionSets.some((s) => s.version === version);
    if (!exists) return null;
    db.config.activeOnboardingVersion = version;
    return { activeVersion: version };
  });
  if (!result)
    return Response.json({ error: "نسخه یافت نشد." }, { status: 404 });
  return Response.json(result);
}
