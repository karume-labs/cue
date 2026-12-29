// guardrails-ignore-file max-file-lines: single-file bun CLI; scripts/ has no absolute alias, so splitting would add illegal relative imports.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

interface Violation {
  rule: string;
  file: string;
  line: number;
  message: string;
}

const ROOT = path.resolve(import.meta.dir, "..");
const SKIP_DIRS = new Set([
  ".agents",
  ".astro",
  ".claude",
  ".cloud-attachments",
  ".expo",
  ".freebuff",
  ".git",
  ".vercel",
  "android",
  "assets",
  "build",
  "coverage",
  "dist",
  "ios",
  "node_modules",
  "patches",
  "public",
  "torrent-daemon",
]);
const CODE_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".astro",
  ".js",
  ".mjs",
  ".cjs",
]);
const CONFIG_FILE = /\.config\.(ts|cjs|js|mjs)$/;
const ENV_MODULE = /^apps\/(mobile|www)\/src\/env\/index\.ts$/;
const PAGE_ENTRY = /^apps\/www\/src\/pages\//;
const TEST_FILE = /(?:^|\/)__tests__\/|\.(?:test|spec)\.(?:ts|tsx|js|mjs|cjs)$/;
// Inline prop types are banned on one line as well as across lines.
const INLINE_PROPS =
  /React\.FC<\{|:\s*FC<\{|^\s*\}\s*:\s*\{|\(\s*\{.*\}\s*:\s*\{|\(\s*[A-Za-z_$][\w$]*\??\s*:\s*\{/;
// Component props must be named types or ComponentProps, never Parameters.
const PARAMETERS_PROPS =
  /\bParameters<typeof\s+[A-Z][\w$]*(?:\s*\.\s*[A-Za-z_$][\w$]*)*(?:\s*<[^>]*>)?\s*>\s*\[0\]/;
const PARAMETERS_PROPS_ALIAS =
  /\btype\s+(?:Props|[A-Za-z_$][\w$]*Props)\s*(?:<[^>]*>)?\s*=\s*Parameters</;
const PARAMETERS_COMPONENT_TYPE =
  /\b(?:React\.)?(?:FC|FunctionComponent)<\s*Parameters</;
const PARAMETERS_COMPONENT_PARAM =
  /(?:^\s*\}\s*:\s*|\(\s*(?:\{.*\}|[A-Za-z_$][\w$]*\??)\s*:\s*)Parameters</;
// Expo Router screens and Astro pages/endpoints keep framework route names and
// may need a default export.
const FRAMEWORK_ROUTES = ["apps/mobile/src/app/", "apps/www/src/pages/"];
// Expo config plugins and native module bindings must default-export.
const FRAMEWORK_CONFIG = ["apps/mobile/plugins/", "apps/mobile/modules/"];
const MOBILE_SRC = "apps/mobile/src/";
// The theme definition is the one place that owns raw colour values.
const THEME_FILES = new Set([
  "apps/mobile/src/lib/colors.ts",
  "apps/mobile/src/lib/use-theme-colors.ts",
]);
const COLOR_LITERAL = /(["'`])#[0-9a-fA-F]{3,8}\1|\brgba?\(|\bhsla?\(/;
const SEVERITY: Record<string, "error" | "warn"> = {
  "max-file-lines": "warn",
  "no-hardcoded-colors": "error",
  "no-process-env": "error",
  "no-relative-import": "error",
  "no-type-casts": "error",
  "no-function-declaration": "error",
  "no-default-export": "error",
  "file-naming": "error",
  "component-export-match": "error",
  "no-inline-props": "error",
  "no-parameters-props": "error",
};

const files: string[] = [];
const walk = (dir: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full);
      continue;
    }
    if (CODE_EXTENSIONS.has(path.extname(entry.name))) files.push(full);
  }
};
walk(ROOT);

const violations: Violation[] = [];
const exemptions: { rule: string; file: string; line: number }[] = [];
const report = (rule: string, file: string, line: number, message: string) => {
  violations.push({ rule, file: path.relative(ROOT, file), line, message });
};
/**
 * Framework and platform constraints can require shapes a rule cannot express.
 * A file may opt out of one rule with a reason
 * (`// guardrails-ignore-file <rule>: <reason>`), and a single line may opt out
 * with `// guardrails-ignore-next-line <rule>: <reason>` on the line before.
 */
const IGNORE = /guardrails-ignore(?:-file|-next-line)?\s+([a-z-]+)\s*:\s*\S/;
const ignoredRules = /guardrails-ignore-file\s+([a-z-]+)\s*:\s*\S/g;

const isFrameworkRoute = (relative: string) =>
  FRAMEWORK_ROUTES.some((prefix) => relative.startsWith(prefix));
const isFrameworkConfig = (relative: string) =>
  FRAMEWORK_CONFIG.some((prefix) => relative.startsWith(prefix));

const checkNaming = (file: string) => {
  const name = path.basename(file);
  const relative = path.relative(ROOT, file).replaceAll("\\", "/");
  // Component files (JSX and Astro components) are PascalCase; all other
  // source files are kebab-case. Router files keep their framework names.
  if (name === "index.ts" || name === "index.tsx") return;
  if (
    CONFIG_FILE.test(name) ||
    isFrameworkRoute(relative) ||
    isFrameworkConfig(relative) ||
    name.endsWith(".d.ts") ||
    name.endsWith(".d.cts")
  )
    return;
  if (name.endsWith(".tsx")) {
    const isPascal = /^[A-Z][A-Za-z0-9]*\.tsx$/.test(name);
    const isTest = /\.(test|spec)\.tsx$/.test(name);
    if (!isPascal && !isTest) {
      report(
        "file-naming",
        file,
        1,
        `${name} must be PascalCase for component files`,
      );
    }
    return;
  }
  if (name.endsWith(".astro")) {
    if (!/^[A-Z][A-Za-z0-9]*\.astro$/.test(name)) {
      report(
        "file-naming",
        file,
        1,
        `${name} must be PascalCase for component files`,
      );
    }
    return;
  }
  const isKebab =
    /^[a-z0-9]+(-[a-z0-9]+)*(\.test|\.spec)?\.(ts|js|mjs|cjs)$/.test(name);
  if (!isKebab) {
    report(
      "file-naming",
      file,
      1,
      `${name} must be kebab-case outside of components`,
    );
  }
};

for (const file of files) {
  const relative = path.relative(ROOT, file).replaceAll("\\", "/");
  const lines = readFileSync(file, "utf8").split("\n");
  const name = path.basename(file);
  const isMobileSource = relative.startsWith(MOBILE_SRC);
  checkNaming(file);

  const fileWideIgnores = new Set(
    [...lines.slice(0, 5).join("\n").matchAll(ignoredRules)].map(
      (match) => match[1],
    ),
  );
  const reportIfAllowed = (
    rule: string,
    line: number,
    message: string,
    previousLine?: string,
  ) => {
    const lineIgnore = previousLine?.match(IGNORE)?.[1];
    if (fileWideIgnores.has(rule) || lineIgnore === rule) {
      exemptions.push({ rule, file: path.relative(ROOT, file), line });
      return;
    }
    report(rule, file, line, message);
  };

  if (lines.length > 150) {
    reportIfAllowed(
      "max-file-lines",
      lines.length,
      `${lines.length} lines (max 150)`,
    );
  }

  // Component files must export the component that matches their filename.
  if (
    name.endsWith(".tsx") &&
    !isFrameworkRoute(relative) &&
    !isFrameworkConfig(relative) &&
    !CONFIG_FILE.test(name) &&
    name !== "index.tsx"
  ) {
    const componentName = name.slice(0, -4);
    const exported = new RegExp(
      `export\\s+(?:const|class|let|var)\\s+${componentName}\\b|export\\s*\\{[^}]*\\b${componentName}\\b`,
    ).test(readFileSync(file, "utf8"));
    if (!exported) {
      reportIfAllowed(
        "component-export-match",
        1,
        `${componentName}.tsx must export a component named ${componentName}`,
      );
    }
  }

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    const previousLine = lines[index - 1];
    if (
      /\bfrom\s+["']\.\.?\//.test(line) ||
      /\b(?:import|require)\(\s*["']\.\.?\//.test(line)
    ) {
      reportIfAllowed(
        "no-relative-import",
        lineNumber,
        line.trim(),
        previousLine,
      );
    }
    if (
      /^\s*(export\s+(default\s+)?)?(async\s+)?function\s+[A-Za-z_$*]/.test(
        line,
      )
    ) {
      reportIfAllowed(
        "no-function-declaration",
        lineNumber,
        line.trim(),
        previousLine,
      );
    }
    if (name.endsWith(".tsx") && INLINE_PROPS.test(line)) {
      reportIfAllowed("no-inline-props", lineNumber, line.trim(), previousLine);
    }
    if (
      PARAMETERS_PROPS.test(line) ||
      PARAMETERS_PROPS_ALIAS.test(line) ||
      (name.endsWith(".tsx") &&
        (PARAMETERS_COMPONENT_TYPE.test(line) ||
          PARAMETERS_COMPONENT_PARAM.test(line)))
    ) {
      reportIfAllowed(
        "no-parameters-props",
        lineNumber,
        line.trim(),
        previousLine,
      );
    }
    if (
      /^export default\s/.test(line) &&
      !CONFIG_FILE.test(name) &&
      !isFrameworkRoute(relative) &&
      !isFrameworkConfig(relative)
    ) {
      reportIfAllowed(
        "no-default-export",
        lineNumber,
        line.trim(),
        previousLine,
      );
    }
    if (/\bas any\b|\bas unknown as\b/.test(line)) {
      reportIfAllowed("no-type-casts", lineNumber, line.trim(), previousLine);
    }
    if (
      /\bprocess\.env\b/.test(line) &&
      !ENV_MODULE.test(relative) &&
      !CONFIG_FILE.test(name) &&
      !(PAGE_ENTRY.test(relative) && !TEST_FILE.test(relative))
    ) {
      reportIfAllowed("no-process-env", lineNumber, line.trim(), previousLine);
    }
    if (
      isMobileSource &&
      !THEME_FILES.has(relative) &&
      !/^\s*(\/\/|\*|\/\*)/.test(line) &&
      COLOR_LITERAL.test(line)
    ) {
      reportIfAllowed(
        "no-hardcoded-colors",
        lineNumber,
        line.trim(),
        previousLine,
      );
    }
  });
}

const strict = process.argv.includes("--strict");
const failures = violations.filter(
  (violation) => strict || SEVERITY[violation.rule] === "error",
);

const byRule = new Map<string, Violation[]>();
for (const violation of violations) {
  byRule.set(violation.rule, [
    ...(byRule.get(violation.rule) ?? []),
    violation,
  ]);
}

for (const [rule, items] of [...byRule].sort()) {
  const level = SEVERITY[rule] ?? "error";
  console.log(`\n${level === "error" ? "✖" : "⚠"} ${rule} (${items.length})`);
  for (const item of items.slice(0, 10)) {
    console.log(`  ${item.file}:${item.line}  ${item.message}`);
  }
  if (items.length > 10) console.log(`  …and ${items.length - 10} more`);
}

if (exemptions.length > 0) {
  const byFile = new Map<string, Set<string>>();
  for (const exemption of exemptions) {
    const rules = byFile.get(exemption.file) ?? new Set<string>();
    rules.add(exemption.rule);
    byFile.set(exemption.file, rules);
  }
  console.log(`\n↷ documented exemptions (${exemptions.length})`);
  for (const [file, rules] of byFile) {
    console.log(`  ${file}  ${[...rules].join(", ")}`);
  }
}

console.log(
  `\n${failures.length === 0 ? "Guardrails satisfied." : `${failures.length} guardrail violation(s).`}${strict ? "" : " Run with --strict to include warnings."}`,
);
process.exit(failures.length === 0 ? 0 : 1);
