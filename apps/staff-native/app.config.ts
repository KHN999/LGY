import type { ConfigContext, ExpoConfig } from "expo/config";

// google-services.json is not in the repo (public). Local builds read the file
// next to this one; EAS cloud builds get it from the GOOGLE_SERVICES_JSON file
// environment variable.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? "./google-services.json",
  },
});
