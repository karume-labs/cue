// Build-time public configuration. babel-preset-expo inlines EXPO_PUBLIC_*
// reads, so the literal process.env access must stay in this module.
export const env = {
  updateManifestURL:
    process.env.EXPO_PUBLIC_UPDATE_MANIFEST_URL ??
    "https://cue.karume.one/updates/android.json",
};
