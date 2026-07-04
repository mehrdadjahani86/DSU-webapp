import { defineConfig } from "prisma/config";

// DATABASE_URL can be set in .env.local for runtime; fall back to default path for CLI.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL ?? "file:./data/miras.db",
  },
});
