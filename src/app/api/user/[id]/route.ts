import { getUser } from "@/lib/engine";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getUser(id);
  if (!user) return Response.json({ error: "کاربر یافت نشد." }, { status: 404 });
  return Response.json({ user });
}
