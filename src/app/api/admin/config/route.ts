import { getDB, mutate } from "@/lib/db";
import { isAdmin } from "@/lib/admin";
import type { PromptTemplates } from "@/lib/types";

export async function GET() {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const db = await getDB();
  return Response.json({ config: db.config });
}

export async function PUT(request: Request) {
  if (!(await isAdmin()))
    return Response.json({ error: "دسترسی ندارید." }, { status: 401 });
  const body = (await request.json()) as {
    model?: string;
    topics?: string[];
    prompts?: Partial<PromptTemplates>;
    appIcon?: string;
  };
  const config = await mutate((db) => {
    if (typeof body.model === "string" && body.model.trim())
      db.config.model = body.model.trim();
    if (Array.isArray(body.topics)) db.config.topics = body.topics;
    if (body.prompts && typeof body.prompts === "object") {
      db.config.prompts = { ...db.config.prompts, ...body.prompts };
    }
    if (body.appIcon !== undefined) db.config.appIcon = body.appIcon || undefined;
    return db.config;
  });
  return Response.json({ config });
}
