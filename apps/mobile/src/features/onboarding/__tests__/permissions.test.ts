import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

// Permission prompts belong to onboarding, with one deliberate exception: the
// moment save flow asks for gallery access at the moment the user saves a moment
// or photo, because Android can deny the earlier onboarding grant. This guard
// scans normal app source (not tests) and fails when a prompt call appears
// anywhere else.

const SRC_ROOT = resolve(import.meta.dir, "../../..");
const ONBOARDING_PERMISSIONS = "features/onboarding/permissions.ts";
const MOMENT_SAVE = "services/moments/moment-service.ts";
const FORBIDDEN = [
  {
    name: "Notifications.requestPermissionsAsync",
    pattern: /\bNotifications\s*\.\s*requestPermissionsAsync\b/,
    allowed: [ONBOARDING_PERMISSIONS],
  },
  {
    name: "MediaLibrary.requestPermissionsAsync",
    pattern: /\bMediaLibrary\s*\.\s*requestPermissionsAsync\b/,
    allowed: [ONBOARDING_PERMISSIONS, MOMENT_SAVE],
  },
  {
    name: "onboardingRequest*",
    pattern: /\bonboardingRequest[A-Za-z0-9_]*\b/,
    allowed: [ONBOARDING_PERMISSIONS],
  },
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

describe("permission prompts stay in onboarding and moment save", () => {
  test("normal app code does not call permission request APIs", () => {
    const violations: string[] = [];
    for (const file of appSourceFiles(SRC_ROOT)) {
      const rel = relative(SRC_ROOT, file).replaceAll("\\", "/");
      const lines = readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, index) => {
        for (const rule of FORBIDDEN) {
          if (rule.allowed.includes(rel)) continue;
          if (rule.pattern.test(line)) {
            violations.push(`${rel}:${index + 1} uses ${rule.name}`);
          }
        }
      });
    }
    expect(violations).toEqual([]);
  });

  test("the onboarding permissions module still holds the onboarding prompts", () => {
    const allowedPath = join(SRC_ROOT, ONBOARDING_PERMISSIONS);
    const source = readFileSync(allowedPath, "utf8");
    expect(source).toMatch(FORBIDDEN[0].pattern);
    expect(source).toMatch(FORBIDDEN[1].pattern);
    expect(source).toMatch(FORBIDDEN[2].pattern);
  });

  test("moment saving asks for gallery access when the device needs it", () => {
    const source = readFileSync(join(SRC_ROOT, MOMENT_SAVE), "utf8");
    expect(source).toMatch(FORBIDDEN[1].pattern);
    expect(source).toMatch(/Platform\.OS/);
    expect(source).toMatch(/Platform\.Version/);
  });
});
