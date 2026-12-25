import {
  AndroidConfig,
  type ConfigPlugin,
  withAndroidManifest,
  withStringsXml,
} from "@expo/config-plugins";

const SITE = "https://cue.karume.one";

const STATEMENTS = JSON.stringify([
  {
    relation: ["delegate_permission/common.handle_all_urls"],
    target: { namespace: "web", site: SITE },
  },
]);

// Tells Android which website belongs to this app. Chrome's
// getInstalledRelatedApps() reads this on apps that do not come from Google
// Play, together with /.well-known/assetlinks.json on the site. Keep the
// package and certificate fingerprint there in step with the installed build.
const withAssetStatements: ConfigPlugin = (config) => {
  config = withStringsXml(config, (config) => {
    config.modResults = AndroidConfig.Strings.setStringItem(
      [
        {
          $: { name: "asset_statements", translatable: "false" },
          _: STATEMENTS,
        },
      ],
      config.modResults,
    );
    return config;
  });
  return withAndroidManifest(config, (config) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(
      config.modResults,
    );
    AndroidConfig.Manifest.addMetaDataItemToMainApplication(
      app,
      "asset_statements",
      "@string/asset_statements",
      "resource",
    );
    return config;
  });
};

export default withAssetStatements;
