import type { ExpoConfig } from "expo/config";

const locationWhenInUsePermission =
  "Autorise My Beach App à utiliser ta position pour centrer la carte.";
const googleMapsApiKey = process.env.GOOGLE_MAPS_API_KEY?.trim();

const config: ExpoConfig = {
  android: {
    adaptiveIcon: {
      backgroundColor: "#F8FBFA",
      foregroundImage: "./assets/adaptive-icon.png",
    },
    ...(googleMapsApiKey
      ? {
          config: {
            googleMaps: {
              apiKey: googleMapsApiKey,
            },
          },
        }
      : {}),
    package: "app.mybeach.mobile",
  },
  assetBundlePatterns: ["**/*"],
  experiments: {
    reactCompiler: true,
    tsconfigPaths: true,
    typedRoutes: true,
  },
  extra: {
    googleMapsApiKeyConfigured: Boolean(googleMapsApiKey),
  },
  icon: "./assets/icon.png",
  ios: {
    appleTeamId: "98FD594FLL",
    bundleIdentifier: "app.mybeach.mobile",
    deploymentTarget: "18.0",
    supportsTablet: true,
    usesAppleSignIn: true,
  },
  locales: {
    fr: {
      ios: {
        NSLocationWhenInUseUsageDescription: locationWhenInUsePermission,
      },
    },
  },
  name: "My Beach App",
  orientation: "portrait",
  platforms: ["ios", "android"],
  plugins: [
    "expo-router",
    "expo-maps",
    [
      "expo-location",
      {
        isAndroidBackgroundLocationEnabled: false,
        isAndroidForegroundServiceEnabled: false,
        isIosBackgroundLocationEnabled: false,
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        locationWhenInUsePermission,
        motionUsagePermission: false,
      },
    ],
    "expo-web-browser",
    "expo-apple-authentication",
    [
      "@react-native-google-signin/google-signin",
      {
        iosUrlScheme:
          "com.googleusercontent.apps.434244613471-2qh4iolluj86n6d8otil2hs4ic071h72",
      },
    ],
    "expo-font",
    "expo-secure-store",
    "expo-status-bar",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#F8FBFA",
        image: "./assets/splash.png",
        resizeMode: "contain",
      },
    ],
  ],
  scheme: "mybeachapp",
  slug: "mybeachapp",
  userInterfaceStyle: "automatic",
  version: "1.0.0",
  web: {
    bundler: "metro",
    favicon: "./assets/favicon.png",
    output: "static",
  },
};

export default config;
