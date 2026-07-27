import "@/global.css";
import { Platform } from "react-native";

export const BottomTabInset = Platform.select({ ios: 10, android: 30 }) ?? 0;
export const MaxContentWidth = 800;

/**
 * Hex mirrors of semantic tokens in `global.css` for APIs that need raw
 * colors (lucide icons, Skia). Keep in sync when tokens change.
 * Primary approximates the oklch values in global.css.
 */
export const TokenHex = {
  light: {
    success: "#047857",
    contentMuted: "#57534E",
    content: "#1C1917",
    primary: "#1C1917",
    buttonPrimaryText: "#F5F3F0",
    track: "#E7E5E4",
  },
  dark: {
    success: "#34D399",
    contentMuted: "#A8A29E",
    content: "#F5F3F0",
    primary: "#E7E5E4",
    buttonPrimaryText: "#1C1917",
    track: "#332F2B",
  },
} as const;
