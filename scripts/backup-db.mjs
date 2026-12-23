// copies the live database to a file without stopping anything.
// usage: node scripts/backup-db.mjs /some/where/store.db
import Database from "better-sqlite3";

const to = process.argv[2];
if (!to) throw new Error("where to? node scripts/backup-db.mjs <file>");

const db = new Database(process.env.DB_FILE || "./data/store.db", { readonly: true });
await db.backup(to);
db.close();
console.log("backed up to", to);
