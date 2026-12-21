import { createHash, randomBytes } from "node:crypto";
import { closeSync, existsSync, lstatSync, openSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { dataDir, type Profile } from "../config/env.ts";
import { Failure } from "../domain/plan.ts";
import { vaultPath } from "./vault.ts";

export const sessionPath = () => join(dataDir(), "session.sqlite");
export const sessionHours = 24;
export const sessionSchema = z.strictObject({
  id: z.string().regex(/^[a-f0-9]{64}$/),
  revision: z.string().regex(/^[a-f0-9]{64}$/),
  environment: z.enum(["sandbox", "production"]),
  advanced: z.boolean(),
  started: z.int().positive(),
  until: z.int().positive(),
});
export type SharedSession = z.infer<typeof sessionSchema>;
const revision = () => createHash("sha256").update(readFileSync(vaultPath())).digest("hex");
export function newSession(profile: Profile, hours: number): SharedSession {
  const started = Date.now();
  return sessionSchema.parse({
    id: randomBytes(32).toString("hex"),
    revision: revision(),
    environment: profile.environment,
    advanced: profile.advanced,
    started,
    until: started + hours * 3600000,
  });
}
export function summary(session: SharedSession) {
  return {
    active: true,
    environment: session.environment,
    expiresAt: new Date(session.until).toISOString(),
  };
}
export function validSession(s: SharedSession) {
  const now = Date.now();
  return (
    s.started <= now &&
    now < s.until &&
    s.until - s.started <= sessionHours * 3600000 &&
    revision() === s.revision
  );
}
// The SQLite row locates one local worker. It contains no password, vault key,
// Robom credential, access token, invoice or request payload.
function database<T>(run: (db: DatabaseSync) => T) {
  const path = sessionPath();
  const dir = lstatSync(dataDir());
  if (
    !dir.isDirectory() ||
    (process.platform !== "win32" && (dir.uid !== process.getuid?.() || (dir.mode & 0o077) !== 0))
  )
    throw new Failure("Oturum için ~/.robom-mcp klasörünü yalnızca kendi kullanıcına aç.");
  closeSync(openSync(path, "a", 0o600));
  const info = lstatSync(path);
  if (
    !info.isFile() ||
    (process.platform !== "win32" && (info.uid !== process.getuid?.() || (info.mode & 0o077) !== 0))
  )
    throw new Failure("Oturum veritabanı izinlerini kontrol et.");
  const sqlite = process.versions.bun
    ? createRequire(import.meta.url)("bun:sqlite").Database
    : process.getBuiltinModule("node:sqlite")?.DatabaseSync;
  if (!sqlite) throw new Failure("Oturum için SQLite destekli Node.js 24+ veya Bun gerekiyor.");
  const db: DatabaseSync = new sqlite(path);
  try {
    db.exec(
      "PRAGMA busy_timeout=2000; PRAGMA trusted_schema=OFF; PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS session (slot INTEGER PRIMARY KEY CHECK(slot=1), id TEXT NOT NULL, state TEXT NOT NULL, changeset INTEGER NOT NULL DEFAULT 0, manual INTEGER NOT NULL DEFAULT 0)",
    );
    return run(db);
  } finally {
    db.close();
  }
}
export function forgetSession(id?: string) {
  if (!existsSync(sessionPath())) return;
  database((db) => {
    if (id) db.prepare("DELETE FROM session WHERE id=?").run(id);
    else db.exec("DELETE FROM session");
  });
}
export function currentSession(): SharedSession | undefined {
  if (!existsSync(sessionPath())) return undefined;
  return database((db) => {
    const row = db.prepare("SELECT id,state FROM session WHERE slot=1").get();
    if (!row) return;
    const session = sessionSchema.parse(JSON.parse(String(row.state)));
    if (session.id === row.id && validSession(session)) return session;
    db.prepare("DELETE FROM session WHERE id=?").run(String(row.id));
  });
}
export function registerSession(session: SharedSession) {
  if (!validSession(session)) throw new Failure("Profil veya oturum değişti.");
  database((db) => {
    db.prepare("INSERT INTO session (slot,id,state) VALUES(1,?,?)").run(
      session.id,
      JSON.stringify(session),
    );
  });
}

// Invalidate draft previews across stdio processes. Manual browser requests
// may also rotate the upstream OAuth token held by the worker.
export function generation() {
  if (!existsSync(sessionPath())) return undefined;
  return database((db) => {
    const row = db.prepare("SELECT id,changeset,manual FROM session WHERE slot=1").get();
    return row ? { stamp: `${row.id}/${row.changeset}`, manual: row.manual } : undefined;
  });
}
export function recordWrite(id: string, manual = false) {
  database((db) => {
    const result = db
      .prepare("UPDATE session SET changeset=changeset+1,manual=manual+? WHERE id=?")
      .run(Number(manual), id);
    if (!result.changes) throw new Failure("Ortak oturum sona erdi.");
  });
}
