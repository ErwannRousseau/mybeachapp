import Constants from "expo-constants";
import { Platform } from "react-native";

export const isNativeMapAvailable =
  Platform.OS === "ios" ||
  (Platform.OS === "android" &&
    Constants.expoConfig?.extra?.googleMapsApiKeyConfigured === true);
