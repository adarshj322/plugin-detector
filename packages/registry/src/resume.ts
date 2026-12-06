import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
} from "node:fs";
import path from "node:path";
import type { RawCandidate } from "./probe.js";

// Resume support for long refreshes: every successful artifact probe is
// appended to a local checkpoint. A later run with the same cache dir skips
// those probes and reuses the evidence. The checkpoint is removed only after
// the run writes a snapshot and manifest.
export const RESUME_FILENAME = "registry-refresh-cache.jsonl";
export const RESUME_VERSION = 1;
// Mutable branches can change within a day; a bounded TTL keeps resumed
// evidence honest without making the cache useless.
export const RESUME_TTL_MS = 24 * 60 * 60 * 1000;

interface ResumeRecord {
  v: number;
  key: string;
  at: string;
  raw: RawCandidate;
}

// Shared probe identity: the source, artifact, and ref that produced the
// evidence. Keep this in sync with the probe cache key; both must agree.
export function probeCacheKey(raw: RawCandidate, sourceId: string): string {
  return [
    sourceId,
    raw.id ?? "",
    raw.repositoryUrl ?? "",
    raw.packageName ?? "",
    raw.pinnedRef ?? "",
    raw.defaultBranch ?? "",
  ].join("|");
}

export function loadResumeCache(
  dir: string,
  now: Date,
): Map<string, RawCandidate> {
  const out = new Map<string, RawCandidate>();
  const file = path.join(dir, RESUME_FILENAME);
  if (!existsSync(file)) return out;
  let text: string;
  try {
    text = readFileSync(file, "utf8");
  } catch {
    return out;
  }
  for (const line of text.split("\n")) {
    if (line.trim() === "") continue;
    let record: unknown;
    try {
      record = JSON.parse(line);
    } catch {
      // A crash can leave a partial final line; ignore it.
      continue;
    }
    if (typeof record !== "object" || record === null) continue;
    const value = record as Partial<ResumeRecord>;
    if (
      value.v !== RESUME_VERSION ||
      typeof value.key !== "string" ||
      typeof value.at !== "string" ||
      typeof value.raw !== "object" ||
      value.raw === null
    ) {
      continue;
    }
    const at = Date.parse(value.at);
    if (Number.isNaN(at)) continue;
    const age = now.getTime() - at;
    if (age < 0 || age > RESUME_TTL_MS) continue;
    out.set(value.key, { ...value.raw, lastVerified: value.at });
  }
  return out;
}

export function appendResumeRecord(
  dir: string,
  key: string,
  raw: RawCandidate,
  now: Date,
): void {
  mkdirSync(dir, { recursive: true });
  const record: ResumeRecord = {
    v: RESUME_VERSION,
    key,
    at: now.toISOString(),
    raw: { ...raw, lastVerified: now.toISOString() },
  };
  appendFileSync(
    path.join(dir, RESUME_FILENAME),
    `${JSON.stringify(record)}\n`,
  );
}

export function clearResumeCache(dir: string): void {
  rmSync(path.join(dir, RESUME_FILENAME), { force: true });
}
