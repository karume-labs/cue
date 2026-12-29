module.exports = (api) => {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "module-resolver",
        {
          root: ["./"],
          alias: {
            "@": "./src",
            "@shared": "../../shared",
            "~": "./",
          },
        },
      ],
      ["@babel/plugin-proposal-decorators", { version: "legacy" }],
      "react-native-reanimated/plugin",
    ].filter(Boolean),
  };
};
