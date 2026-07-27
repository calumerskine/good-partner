import "@/global.css";
import { Platform } from "react-native";

export const BottomTabInset = Platform.select({ ios: 10, android: 30 }) ?? 0;
export const MaxContentWidth = 800;
