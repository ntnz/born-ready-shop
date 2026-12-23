import { defineConfig } from "drizzle-kit";
import fs from "fs";
import path from "path";

const url = process.env.DB_FILE || "./data/store.db";
fs.mkdirSync(path.dirname(url), { recursive: true });

export default defineConfig({
  schema: "./db/schema.ts",
  out: "./drizzle",
  dialect: "sqlite",
  dbCredentials: {
    url,
  },
});
