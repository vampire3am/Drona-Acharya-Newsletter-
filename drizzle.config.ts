import { defineConfig } from "drizzle-kit";
import { loadLocalEnvFile } from "./src/db/load-env";

loadLocalEnvFile();

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "postgresql://user:pass@localhost:5432/samirs_newsletter",
  },
  strict: true,
  verbose: true,
});
