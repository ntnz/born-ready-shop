// sets up / updates the database tables. runs every time the container starts,
// does nothing if it's already up to date
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import fs from "fs";
import path from "path";

const file = process.env.DB_FILE || "./data/store.db";
fs.mkdirSync(path.dirname(file), { recursive: true });

const sqlite = new Database(file);
migrate(drizzle(sqlite), { migrationsFolder: "./drizzle" });
sqlite.close();
console.log("db ok:", file);
