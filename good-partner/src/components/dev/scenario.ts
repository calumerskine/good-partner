import type { ReactNode } from "react";
import type { AppNav } from "@/components/shell/nav";
import type { RegionId } from "@/components/stage/stage";
import type { Fixture, FixtureContent, FixtureName, FixtureSpec } from "./fixtures";

export type { FixtureName, FixtureSpec } from "./fixtures";
export { fixture } from "./fixtures";

/** One state in the gallery (06 §4.13). Rendered inside a `FixtureProvider`. */
export type Scenario = {
  id: string;
  group: string;
  label: string;
  /** Default `first`. */
  fixture?: FixtureName | { name: FixtureName; patch: Partial<FixtureSpec> };
  /** Applied first. */
  content?: (c: FixtureContent) => FixtureContent;
  /** Applied after `buildFixture`. */
  edit?: (f: Fixture, c: FixtureContent) => Fixture;
  region?: RegionId;
  /** No stage: a full screen. */
  bare?: boolean;
  /** The stage's HUD top row, where the real scene draws one above the region (the onboarding HUD's Back). */
  hudTop?(): ReactNode;
  nav?: Partial<AppNav>;
  render(): ReactNode;
};
