# Cue Project Rules

> **Organization guardrails (source of truth):** the canonical standards are mirrored in
> [`.agents/guardrails/`](guardrails/AGENTS.md). Read
> [`.agents/guardrails/rules/AGENT-USAGE.MD`](guardrails/rules/AGENT-USAGE.MD) before writing
> code, then load the stack-specific rules that apply to the files you touch. The summary below
> is the project-local floor; the mirrored rules win where they are more specific.

## Stack

- `apps/mobile`: Expo SDK 57 / React Native 0.86 / React 19 app, Expo Router routes in
  `apps/mobile/src/app`, uniwind (Tailwind classes through `className`) plus the
  rn-primitives-based components in `apps/mobile/src/components/ui`, zustand stores and
  TanStack Query.
- `apps/www`: Astro 7 static site with Tailwind, `.astro` components, MDX blog posts in
  `apps/www/src/content/blog`.
- Monorepo with bun workspaces. Alias `@/*` maps to `<app>/src/*`; mobile also maps
  `~/*` to `apps/mobile/*`.

## Guardrail rules that apply here

Always-on (all code): `GENERAL.MD`, `NAMING.MD`, `FEATURE-FOLDER.MD`, `FALLBACKS.MD`,
`TOOLING.MD`, `ENV-VARS.MD`.

Stack-specific:

- Mobile: `REACT-NATIVE.MD` (continuous native generation, Expo plugins, mobile UX
  patterns), `REACT-NATIVE-REUSABLES.MD` (check variants and props first),
  `REACT.MD` (arrow components, PascalCase component files, props interfaces, hooks),
  `LOADING.MD` (skeletons for data, spinners only in buttons), `DATA-FETCHING.MD`
  (TanStack Query for server state, query keys in `keys` modules). Every file follows the
  rules, including the UI components in `apps/mobile/src/components/ui`.
- Site: general TypeScript rules apply to `apps/www/src/**/*.ts`; `.astro` components use
  Tailwind classes and the shared `SeoHead` component.

## Rules from the guardrails repo that do not apply

These rules target libraries/stacks that Cue does not use, so they are not copied into the
enforcement script:

- `NEXTJS.MD`, `SEO.MD`, `SHADCN.MD`, `MANTINE.MD`, `STYLING.MD` web sections (Cue uses
  Tailwind/uniwind classes, not Mantine or Next.js).
- `DRIZZLE.MD`, `SEEDING.MD`, `AUTH.MD`, `ORPC.MD`, `ELYSIA-EDEN.MD`, `API-CONTRACT.MD`,
  `VALIDATION.MD`, `STATE-MANAGEMENT.MD` (no database, auth, API router, URL-state library
  or schema validator in this repo).
- `DATA-TABLES.MD`, `DATA-TABLE-TOOLBAR.MD`, `PRODUCTS-PAGE.MD`, `SKILL-CREATION.MD`.

## Cue-specific constraints

- **Design system only:** no hardcoded colours in `apps/mobile` outside the theme definition
  (`src/lib/colors.ts`, `src/lib/use-theme-colors.ts`). Use the theme tokens or Tailwind/uniwind
  classes.
- **Component files and template:** JSX and Astro component files are PascalCase and
  export the component matched to the file name (`BottomSheetModal.tsx` exports
  `BottomSheetModal`). Every other source file is kebab-case. Follow the `REACT.MD`
  component template: an `interface` for the props (`Props` or `<Feature>Props`), an arrow
  component with a named export, and `React.FC<Props>` where it applies. UI components in
  `apps/mobile/src/components/ui/` follow the same rules.
- **No raw `process.env`** outside `apps/mobile/src/env/index.ts` and
  `apps/www/src/env/index.ts`. Read from those env modules everywhere else.
- **Framework-required defaults:** `export default` is allowed only in Expo Router route
  files (`apps/mobile/src/app/**`), Astro route files and endpoints (`apps/www/src/pages/**`),
  Expo config plugins (`apps/mobile/plugins/**`), native modules (`apps/mobile/modules/**`)
  and config files (`*.config.ts`). All other components and functions are arrow functions
  with named exports.
- **Route names** follow the router (`_layout.tsx`, `[id].tsx`, `(tabs)`, `+not-found.tsx`,
  `robots.txt.ts`, ...) and are exempt from kebab-case.
- **No inline style rule for mobile:** React Native needs dynamic `style` objects for
  insets, sizes and animation values; the token rule above replaces the web inline-style
  guardrail.
- **Keep `apps/www` copy checkable:** site copy must match what `apps/mobile` really does.
- **Do not edit `node_modules`:** use `patchedDependencies` in root `package.json` (see
  `apps/mobile/patches/`).

## Verification (mandatory before declaring work done)

```sh
bun format
bun lint
bun guardrails
bun typecheck
bun test
```

`bun guardrails` scans every code file (TypeScript, TSX, Astro and JS, including
`components/ui`) and enforces the mechanical hard rules: PascalCase component files that
export the component named after the file, kebab-case for all other files, no inline prop
types, absolute imports, named exports, arrow functions (no `function` declarations), no
`as any` / `as unknown as` casts, no `process.env` outside env modules, no hardcoded
mobile colours, and reports the tracked file-size backlog as warnings. Pass `--strict` to
promote warnings to errors.

The pre-commit hook runs Biome, `bun typecheck` and `bun guardrails`. Resolve failures
instead of bypassing them with `--no-verify`.

## Keeping the rules in sync

`.agents/guardrails/` is a copy of the canonical `/mnt/p5/CODEINE/guardrails` source. After
the source changes, re-copy `rules/`, `examples/`, `AGENTS.md` and `README.MD`, and copy the
skill into `.agents/skills/karume-guardrails/`. Do not edit the mirror in place; edit the
source of truth and re-sync.
