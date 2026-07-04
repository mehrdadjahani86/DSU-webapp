import { buildRoadmapForUser } from "@/lib/engine";
import { getUser } from "@/lib/engine";
import { runBackgroundJob } from "@/lib/jobs";

export async function POST(request: Request) {
  try {
    const { userId } = (await request.json()) as { userId: string };
    if (!userId)
      return Response.json({ error: "ورودی نامعتبر" }, { status: 400 });

    const user = await getUser(userId);
    if (!user) return Response.json({ error: "کاربر یافت نشد" }, { status: 404 });

    if (user.roadmapStatus === "ready" && user.roadmap) {
      return Response.json({ ok: true, status: "ready" });
    }

    runBackgroundJob("roadmap-build", () => buildRoadmapForUser(userId));
    return Response.json({ ok: true, status: "building" });
  } catch (e) {
    return Response.json(
      { error: e instanceof Error ? e.message : "خطا" },
      { status: 500 },
    );
  }
}
