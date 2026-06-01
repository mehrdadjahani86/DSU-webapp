import { cookies } from "next/headers";
import { ADMIN_COOKIE, adminPassword } from "@/lib/admin";

export async function POST(request: Request) {
  const { password } = (await request.json()) as { password?: string };
  if (!password || password !== adminPassword()) {
    return Response.json({ error: "رمز عبور اشتباه است." }, { status: 401 });
  }
  const store = await cookies();
  store.set(ADMIN_COOKIE, adminPassword(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
  return Response.json({ ok: true });
}
