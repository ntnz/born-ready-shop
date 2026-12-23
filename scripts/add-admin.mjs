// adds an admin, or changes an existing admin's password.
// usage: node scripts/add-admin.mjs   (asks for everything, doesn't show the password)
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import readline from "readline";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: !!process.stdin.isTTY });
const lines = rl[Symbol.asyncIterator]();
let hide = false;
const write = rl._writeToOutput.bind(rl);
rl._writeToOutput = (s) => {
  if (!hide) write(s); // don't echo the password as it's typed
};
async function ask(q, secret = false) {
  process.stdout.write(q);
  hide = secret;
  const { value } = await lines.next();
  hide = false;
  if (secret) process.stdout.write("\n");
  return value || "";
}

const email = (await ask("Email: ")).trim().toLowerCase();
const name = (await ask("Name: ")).trim();
const password = await ask("Password: ", true);
rl.close();

if (!email.includes("@") || !name) throw new Error("need an email and a name");
if (password.length < 8) throw new Error("password needs to be at least 8 characters");

const db = new Database(process.env.DB_FILE || "./data/store.db");
const hash = await bcrypt.hash(password, 10);
const old = db.prepare("select id from admins where email = ?").get(email);
if (old) {
  db.prepare("update admins set name = ?, password_hash = ? where id = ?").run(name, hash, old.id);
  db.prepare("delete from admin_sessions where admin_id = ?").run(old.id); // log them out everywhere
  console.log(`updated ${email}`);
} else {
  db.prepare("insert into admins (email, name, password_hash) values (?, ?, ?)").run(email, name, hash);
  console.log(`added ${email} - log in at /login`);
}
if (db.prepare("select 1 from artists where email = ?").get(email)) {
  console.log("heads up: there's also an artist account with that email. logins will go to the admin one");
}
