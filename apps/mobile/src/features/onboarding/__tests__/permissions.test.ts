import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

// Permission prompts belong to onboarding only. This guard scans normal app
// source (not tests) and fails when a prompt call appears outside the single
// onboarding permissions module.

const SRC_ROOT = resolve(import.meta.dir, "../../..");
const ALLOWED = "features/onboarding/permissions.ts";
const FORBIDDEN = [
  {
    name: "Notifications.requestPermissionsAsync",
    pattern: /\bNotifications\s*\.\s*requestPermissionsAsync\b/,
  },
  {
    name: "MediaLibrary.requestPermissionsAsync",
    pattern: /\bMediaLibrary\s*\.\s*requestPermissionsAsync\b/,
  },
  { name: "onboardingRequest*", pattern: /\bonboardingRequest[A-Za-z0-9_]*\b/ },
];

const appSourceFiles = (dir: string): string[] => {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      files.push(...appSourceFiles(full));
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry.name)) continue;
    if (/\.(test|spec)\.(ts|tsx)$/.test(entry.name)) continue;
    files.push(full);
  }
  return files;
};

describe("permission prompts stay in onboarding", () => {
  test("normal app code does not call permission request APIs", () => {
    const violations: string[] = [];
    for (const file of appSourceFiles(SRC_ROOT)) {
      const rel = relative(SRC_ROOT, file).replaceAll("\\", "/");
      if (rel === ALLOWED) continue;
      const lines = readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, index) => {
        for (const rule of FORBIDDEN) {
          if (rule.pattern.test(line)) {
            violations.push(`${rel}:${index + 1} uses ${rule.name}`);
          }
        }
      });
    }
    expect(violations).toEqual([]);
  });

  test("the onboarding permissions module is still scanned as the only exception", () => {
    const allowedPath = join(SRC_ROOT, ALLOWED);
    const source = readFileSync(allowedPath, "utf8");
    expect(source).toMatch(FORBIDDEN[0].pattern);
    expect(source).toMatch(FORBIDDEN[1].pattern);
    expect(source).toMatch(FORBIDDEN[2].pattern);
  });
});
