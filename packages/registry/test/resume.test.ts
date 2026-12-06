import test from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  appendResumeRecord,
  clearResumeCache,
  loadResumeCache,
  probeCacheKey,
  RESUME_FILENAME,
  RESUME_TTL_MS,
  type RawCandidate,
} from "../src/index.js";

const NOW = new Date("2026-12-01T00:00:00.000Z");
const RAW: RawCandidate = {
  id: "owner/repo/skill",
  name: "skill",
  repositoryUrl: "https://github.com/owner/repo",
  pinnedRef: "v1.0.0",
  license: "MIT",
};

function tmpDir(): string {
  return mkdtempSync(join(tmpdir(), "pd-resume-"));
}

test("completed probes round-trip with their original timestamp", () => {
  const dir = tmpDir();
  const key = probeCacheKey(RAW, "source-a");
  appendResumeRecord(dir, key, RAW, NOW);
  const loaded = loadResumeCache(dir, NOW);
  assert.deepEqual(loaded.get(key), {
    ...RAW,
    lastVerified: NOW.toISOString(),
  });
});

test("entries older than the TTL are ignored", () => {
  const dir = tmpDir();
  const key = probeCacheKey(RAW, "source-a");
  appendResumeRecord(dir, key, RAW, NOW);
  const later = new Date(NOW.getTime() + RESUME_TTL_MS + 1);
  assert.equal(loadResumeCache(dir, later).size, 0);
});

test("a partial or corrupt line is ignored, valid lines survive", () => {
  const dir = tmpDir();
  const key = probeCacheKey(RAW, "source-a");
  appendResumeRecord(dir, key, RAW, NOW);
  appendFileSync(join(dir, RESUME_FILENAME), '{"v":1,"key":"truncated"');
  assert.equal(loadResumeCache(dir, NOW).size, 1);
});

test("clearing removes the checkpoint", () => {
  const dir = tmpDir();
  appendResumeRecord(dir, probeCacheKey(RAW, "source-a"), RAW, NOW);
  assert.ok(existsSync(join(dir, RESUME_FILENAME)));
  clearResumeCache(dir);
  assert.equal(existsSync(join(dir, RESUME_FILENAME)), false);
});
