import fs from "node:fs";
import path from "node:path";
import {
  type AndroidManifest,
  type ConfigPlugin,
  type ExportedConfigWithProps,
  withAndroidManifest,
  withDangerousMod,
} from "@expo/config-plugins";

const NETWORK_SECURITY_CONFIG = "network_security_config.xml";
const NETWORK_SECURITY_RESOURCE = `@xml/${NETWORK_SECURITY_CONFIG.replace(
  /\.xml$/,
  "",
)}`;

// Permits cleartext HTTP traffic only to the on-device torrent daemon
// (127.0.0.1 / localhost). All API traffic stays HTTPS-only.
const withLocalhostCleartext: ConfigPlugin = (config) => {
  config = withAndroidManifest(
    config,
    (config: ExportedConfigWithProps<AndroidManifest>) => {
      const mainApp = config.modResults.manifest.application?.[0];
      if (!mainApp) {
        throw new Error(
          "with-localhost-cleartext: could not find <application> in AndroidManifest.xml",
        );
      }
      mainApp.$["android:networkSecurityConfig"] = NETWORK_SECURITY_RESOURCE;
      return config;
    },
  );

  config = withDangerousMod(config, [
    "android",
    (config: ExportedConfigWithProps) => {
      const resXmlDir = path.join(
        config.modRequest.platformProjectRoot,
        "app",
        "src",
        "main",
        "res",
        "xml",
      );
      fs.mkdirSync(resXmlDir, { recursive: true });
      const sourcePath = path.join(
        config.modRequest.projectRoot,
        "plugins",
        NETWORK_SECURITY_CONFIG,
      );
      const source = fs.readFileSync(sourcePath, "utf8");
      fs.writeFileSync(path.join(resXmlDir, NETWORK_SECURITY_CONFIG), source);

      // Debug builds also need cleartext to 10.0.2.2, the Android emulator's
      // alias for the host, to load the Metro bundle.
      const debugXmlDir = path.join(
        config.modRequest.platformProjectRoot,
        "app",
        "src",
        "debug",
        "res",
        "xml",
      );
      fs.mkdirSync(debugXmlDir, { recursive: true });
      const debugSource = source.replace(
        "    </domain-config>",
        '        <domain includeSubdomains="false">10.0.2.2</domain>\n    </domain-config>',
      );
      fs.writeFileSync(
        path.join(debugXmlDir, NETWORK_SECURITY_CONFIG),
        debugSource,
      );
      return config;
    },
  ]);

  return config;
};

export default withLocalhostCleartext;
