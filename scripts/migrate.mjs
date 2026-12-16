// Applique les fichiers supabase/migrations/*.sql dans l'ordre.
// Usage : node --env-file=.env.local scripts/migrate.mjs
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("SUPABASE_DB_URL manquant dans .env.local");
  process.exit(1);
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();
await client.query(
  "create table if not exists _migrations (nom text primary key, at timestamptz not null default now())",
);
const deja = new Set((await client.query("select nom from _migrations")).rows.map((r) => r.nom));
const dir = "supabase/migrations";
for (const nom of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
  if (deja.has(nom)) continue;
  const sql = readFileSync(join(dir, nom), "utf8");
  await client.query("begin");
  try {
    await client.query(sql);
    await client.query("insert into _migrations (nom) values ($1)", [nom]);
    await client.query("commit");
    console.log("appliquée :", nom);
  } catch (e) {
    await client.query("rollback");
    console.error("échec :", nom, e.message);
    process.exit(1);
  }
}
await client.end();
console.log("ok");
