import { cookies } from "next/headers";

export const ADMIN_COOKIE = "dsu_admin";

export function adminPassword(): string {
  return process.env.ADMIN_PASSWORD || "admin1234";
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  return !!token && token === adminPassword();
}

export async function requireAdmin(): Promise<Response | null> {
  if (!(await isAdmin())) {
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  }
  return null;
}
