import "@/global.css";
import { Platform } from "react-native";

import type { FamilyName } from "@/utils/theme/family";

export const BottomTabInset = Platform.select({ ios: 10, android: 30 }) ?? 0;
export const MaxContentWidth = 800;

/**
 * Hex mirrors of the semantic tokens in `global.css`, for the APIs that cannot
 * take a class name — lucide icons, Skia, `ActivityIndicator`, the ruler ticks.
 * `global.css` is the source of truth for anything rendered with `className`;
 * this file must be edited alongside it.
 */
export const Colors = {
  light: {
    canvas: "#FEF5F7",
    canvasSubtle: "#F6EAED",
    surface: "#FFFFFF",
    card: "#FFFFFF",
    cardLedge: "#E3D0D5",
    content: "#262C46",
    contentMuted: "#575D72",
    primary: "#262C46",
    border: "#F0E4E7",
    borderStrong: "#D8C5CA",
    track: "#F0E4E7",
    accent: "#443393",
    accentSoft: "#E8EEFE",
    success: "#056643",
    successSoft: "#D2FAE4",
    danger: "#CC113A",
    navy: "#262C46",
    navy2: "#343B58",
    navyMuted: "#BBCFFF",
    navyTrack: "#49516F",
    navyInk: "#FFFFFF",
    buttonPrimaryText: "#F8F1F3",
  },
  dark: {
    canvas: "#0C0F1A",
    canvasSubtle: "#131624",
    surface: "#191D2D",
    card: "#191D2D",
    cardLedge: "#2D3245",
    content: "#F8F1F3",
    contentMuted: "#ABB0C5",
    primary: "#F8F1F3",
    border: "#262A3C",
    borderStrong: "#3C4155",
    track: "#262A3C",
    accent: "#B7B5FC",
    accentSoft: "#302D55",
    success: "#61ECAE",
    successSoft: "#083724",
    danger: "#F8767C",
    navy: "#262C46",
    navy2: "#343B58",
    navyMuted: "#BBCFFF",
    navyTrack: "#49516F",
    navyInk: "#FFFFFF",
    buttonPrimaryText: "#262C46",
  },
} as const;

export type ColorScheme = keyof typeof Colors;
export type ColorToken = keyof (typeof Colors)["light"];

/** The subset a CMS editor is allowed to point an accent or tint at. */
export const AccentTokens = ["accent", "content", "success", "contentMuted"] as const;
export type AccentToken = (typeof AccentTokens)[number];

/** Horizontal margin of every screen, applied by `Screen` unless overridden. */
export const ScreenGutter = 20;

/** 8px spatial grid. Mirrors `--spacing-*`; use classes where you can. */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  "2xl": 48,
} as const;


/** The roles of one family in one scheme. `figure` is a dimension's tile shape. */
export type FamilyRoles = {
  face: string;
  ledge: string;
  on: string;
  soft: string;
  softLedge: string;
  ink: string;
  figure?: string;
};

/**
 * Every family's hexes, for Skia, lucide and the rim logic that cannot take a
 * class. Written as literals, one block per scheme, so `tokens.check.mjs` can
 * read them as text and hold each to its `--color-<family>-<role>` token.
 */
export const Families: Record<FamilyName, { light: FamilyRoles; dark: FamilyRoles }> = {
  action: {
    light: { face: "#8E86E9", ledge: "#5E52B0", on: "#FFFFFF", soft: "#BBCFFF", softLedge: "#98B0EB", ink: "#443393" },
    dark: { face: "#8E86E9", ledge: "#5E52B0", on: "#FFFFFF", soft: "#242241", softLedge: "#3D3A60", ink: "#E1E1FF" },
  },
  done: {
    light: { face: "#06F3A6", ledge: "#06B57A", on: "#262C46", soft: "#E7F8EF", softLedge: "#BCE7CF", ink: "#005638" },
    dark: { face: "#06F3A6", ledge: "#06B57A", on: "#262C46", soft: "#002F1D", softLedge: "#044C32", ink: "#CEEDDC" },
  },
  destructive: {
    light: { face: "#CC113A", ledge: "#7B011E", on: "#FFFFFF", soft: "#FEEFEF", softLedge: "#FDCDCC", ink: "#7B242D" },
    dark: { face: "#CC113A", ledge: "#7B011E", on: "#FFFFFF", soft: "#42131A", softLedge: "#632A30", ink: "#FEDBDA" },
  },
  neutral: {
    light: { face: "#FFFFFF", ledge: "#E3D0D5", on: "#262C46", soft: "#FFFFFF", softLedge: "#E3D0D5", ink: "#262C46" },
    dark: { face: "#2D3245", ledge: "#191D2D", on: "#F8F1F3", soft: "#191D2D", softLedge: "#2D3245", ink: "#F8F1F3" },
  },
  presence: {
    light: { face: "#71E1F9", ledge: "#31AAC1", on: "#141414", soft: "#E4F8FC", softLedge: "#B2E5F1", ink: "#0A515D", figure: "#373EE6" },
    dark: { face: "#71E1F9", ledge: "#31AAC1", on: "#141414", soft: "#062C33", softLedge: "#1D464F", ink: "#C7ECF5", figure: "#373EE6" },
  },
  expression: {
    light: { face: "#F91548", ledge: "#A5012B", on: "#141414", soft: "#FEEFEF", softLedge: "#FDCDCC", ink: "#7B242D", figure: "#FF9D01" },
    dark: { face: "#F91548", ledge: "#A5012B", on: "#141414", soft: "#421518", softLedge: "#632C2E", ink: "#FEDBDA", figure: "#FF9D01" },
  },
  initiative: {
    light: { face: "#FF9D01", ledge: "#B87002", on: "#141414", soft: "#FEF1E4", softLedge: "#F4D4B5", ink: "#663D03", figure: "#F91548" },
    dark: { face: "#FF9D01", ledge: "#B87002", on: "#141414", soft: "#392001", softLedge: "#5B3606", ink: "#F8E0C9", figure: "#F91548" },
  },
  resilience: {
    light: { face: "#9330B1", ledge: "#59006F", on: "#FFFFFF", soft: "#FAEFFE", softLedge: "#EAD0F3", ink: "#612E71", figure: "#FE2494" },
    dark: { face: "#9330B1", ledge: "#59006F", on: "#FFFFFF", soft: "#341A3D", softLedge: "#51315B", ink: "#F0DDF7", figure: "#FE2494" },
  },
  curiosity: {
    light: { face: "#B0EA02", ledge: "#83AF05", on: "#141414", soft: "#F0F6E7", softLedge: "#D2E2BB", ink: "#3B5002", figure: "#009D00" },
    dark: { face: "#B0EA02", ledge: "#83AF05", on: "#141414", soft: "#1E2C00", softLedge: "#354711", ink: "#DEEACD", figure: "#009D00" },
  },
  reliability: {
    light: { face: "#FE2494", ledge: "#AE0062", on: "#141414", soft: "#FEEFF3", softLedge: "#FACCDB", ink: "#772549", figure: "#9330B1" },
    dark: { face: "#FE2494", ledge: "#AE0062", on: "#141414", soft: "#401527", softLedge: "#602C40", ink: "#FCDAE5", figure: "#9330B1" },
  },
};
/** Mirrors `--radius-*`. Sheets round 28 at the top; a tile rounds at 13% of its size. */
export const Radii = {
  sm: 6,
  tile: 14,
  card: 16,
  sheet: 20,
  anchor: 22,
  button: 24,
  pill: 999,
} as const;

/** Slab height in points: how far a piece's face stands off its ledge. */
export const Depth = {
  sm: 4,
  control: 6,
  anchor: 8,
  card: 10,
} as const;
