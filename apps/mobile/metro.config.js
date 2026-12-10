// Suppress Node.js DEP0205 ("module.register() is deprecated") noise from
// Metro worker processes. Metro loads this file before forking workers, so the
// env var propagates to them regardless of how `expo start` was launched.
process.env.NODE_NO_WARNINGS = "1";

const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");
const path = require("node:path");

const projectRoot = __dirname;
// In this monorepo bun hoists dependencies to the repo root node_modules, not
// to apps/mobile/node_modules. Metro must look in both places or it resolves
// nothing outside the app folder.
const workspaceRoot = path.resolve(projectRoot, "../..");

const config = getDefaultConfig(projectRoot);
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
  path.resolve(workspaceRoot, "node_modules"),
];

// metro config removed sql transformer

module.exports = withUniwindConfig(config, {
  // relative path to your global.css file (from previous step)
  cssEntryFile: "./src/styles/global.css",
  // (optional) path where we gonna auto-generate typings
  // defaults to project's root
  dtsFile: "./uniwind-types.d.ts",
});
