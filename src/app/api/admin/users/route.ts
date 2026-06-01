import { getDB } from "@/lib/db";
import { isAdmin } from "@/lib/admin";

export async function GET() {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const db = await getDB();
  const users = db.users.map((u) => ({
    id: u.id,
    callName: u.callName,
    createdAt: u.createdAt,
    level: u.profile?.level ?? null,
    tagCount: u.profile?.tags.length ?? 0,
    hasRoadmap: !!u.roadmap,
    xp: u.progress.xp,
    streak: u.streak.count,
  }));
  return Response.json({ users });
}
