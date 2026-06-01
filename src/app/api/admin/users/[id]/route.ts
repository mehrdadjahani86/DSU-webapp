import { getDB, mutate } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import type { Profile } from "@/lib/types";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const { id } = await params;
  const db = await getDB();
  const user = db.users.find((u) => u.id === id);
  if (!user) return Response.json({ error: "کاربر یافت نشد." }, { status: 404 });
  return Response.json({ user });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const { id } = await params;
  const body = (await request.json()) as {
    callName?: string;
    profile?: Partial<Profile>;
  };
  const user = await mutate((db) => {
    const u = db.users.find((x) => x.id === id);
    if (!u) return null;
    if (typeof body.callName === "string" && body.callName.trim())
      u.callName = body.callName.trim();
    if (body.profile) {
      const base: Profile =
        u.profile ?? {
          version: 0,
          tags: [],
          strengths: [],
          weaknesses: [],
          summary: "",
          level: "مبتدی",
          topicLevels: {},
          updatedAt: new Date().toISOString(),
        };
      u.profile = {
        ...base,
        ...body.profile,
        version: base.version + 1,
        updatedAt: new Date().toISOString(),
      };
    }
    return u;
  });
  if (!user) return Response.json({ error: "کاربر یافت نشد." }, { status: 404 });
  return Response.json({ user });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const { id } = await params;
  await mutate((db) => {
    db.users = db.users.filter((u) => u.id !== id);
  });
  return Response.json({ ok: true });
}
