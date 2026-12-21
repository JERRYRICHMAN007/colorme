import "server-only";
import { get, run } from "./db";
import { CONTENT_KEYS, DEFAULT_CONTENT, type ContentMap } from "@/content/defaults";

/** Read one editable content block: saved admin value if present, otherwise the default. */
export async function getContent<K extends keyof ContentMap>(key: K): Promise<ContentMap[K]> {
  try {
    const row = await get<{ value: string }>("SELECT value FROM settings WHERE key = ?", `content:${key}`);
    if (row) return JSON.parse(row.value) as ContentMap[K];
  } catch {
    // fall through to defaults on any parse/db problem
  }
  return DEFAULT_CONTENT[key];
}

export async function getAllContent(): Promise<ContentMap> {
  const out = {} as ContentMap;
  for (const k of CONTENT_KEYS) (out as Record<string, unknown>)[k] = await getContent(k);
  return out;
}

export async function saveContent(key: keyof ContentMap, value: unknown) {
  await run(
    "INSERT INTO settings(key, value, updated_at) VALUES(?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
    `content:${key}`,
    JSON.stringify(value),
  );
}

export async function resetContent(key: keyof ContentMap) {
  await run("DELETE FROM settings WHERE key = ?", `content:${key}`);
}

/** Lightweight shape check so a typo in the admin editor can't break the public site. */
export function validateContent(key: keyof ContentMap, value: unknown): string | null {
  const def = DEFAULT_CONTENT[key];
  if (Array.isArray(def)) {
    if (!Array.isArray(value)) return "Expected a list ( [ ... ] ).";
    const sample = def[0] as Record<string, unknown> | undefined;
    if (sample) {
      const required = ["id", "q", "prompt", "name", "title"].filter((f) => f in sample);
      for (const [i, item] of (value as unknown[]).entries()) {
        if (typeof item !== "object" || item === null) return `Item ${i + 1} must be an object.`;
        for (const f of required) if (!(f in (item as object))) return `Item ${i + 1} is missing "${f}".`;
      }
    }
    return null;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return "Expected an object ( { ... } ).";
  for (const f of Object.keys(def as object)) if (!(f in (value as object))) return `Missing field "${f}".`;
  return null;
}
