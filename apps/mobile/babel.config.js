module.exports = (api) => {
  api.cache(true);
  const isProduction =
    process.env.BABEL_ENV === "production" ||
    process.env.NODE_ENV === "production";
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "module-resolver",
        {
          root: ["./"],
          alias: {
            "@": "./src",
            "~": "./",
          },
        },
      ],
      ["@babel/plugin-proposal-decorators", { version: "legacy" }],
      // Debug logs are stripped from the release bundle only, so a debug build
      // keeps them for device checks.
      isProduction ? "./babel-plugins/strip-console.js" : null,
      "react-native-reanimated/plugin",
    ].filter(Boolean),
  };
};
