import type { ReactElement } from "react";
import Svg, { Circle as SvgCircle } from "react-native-svg";

// One module per icon: the package root pulls in all ~1,500 of them.
import { AnchorIcon } from "phosphor-react-native/src/icons/Anchor";
import { ArrowClockwiseIcon } from "phosphor-react-native/src/icons/ArrowClockwise";
import { ArrowRightIcon } from "phosphor-react-native/src/icons/ArrowRight";
import { ArrowsLeftRightIcon } from "phosphor-react-native/src/icons/ArrowsLeftRight";
import { ArrowsCounterClockwiseIcon } from "phosphor-react-native/src/icons/ArrowsCounterClockwise";
import { BellIcon } from "phosphor-react-native/src/icons/Bell";
import { CalendarBlankIcon } from "phosphor-react-native/src/icons/CalendarBlank";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { ChatCircleIcon } from "phosphor-react-native/src/icons/ChatCircle";
import { CheckIcon } from "phosphor-react-native/src/icons/Check";
import { CircleIcon } from "phosphor-react-native/src/icons/Circle";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { CompassIcon } from "phosphor-react-native/src/icons/Compass";
import { EnvelopeIcon } from "phosphor-react-native/src/icons/Envelope";
import { HeartIcon } from "phosphor-react-native/src/icons/Heart";
import { LeafIcon } from "phosphor-react-native/src/icons/Leaf";
import { LightningIcon } from "phosphor-react-native/src/icons/Lightning";
import { LockIcon } from "phosphor-react-native/src/icons/Lock";
import { MinusIcon } from "phosphor-react-native/src/icons/Minus";
import { NotePencilIcon } from "phosphor-react-native/src/icons/NotePencil";
import { PlusIcon } from "phosphor-react-native/src/icons/Plus";
import { ShieldIcon } from "phosphor-react-native/src/icons/Shield";
import { ShuffleIcon } from "phosphor-react-native/src/icons/Shuffle";
import { SparkleIcon } from "phosphor-react-native/src/icons/Sparkle";
import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { TrophyIcon } from "phosphor-react-native/src/icons/Trophy";
import { UserIcon } from "phosphor-react-native/src/icons/User";
import { WarningCircleIcon } from "phosphor-react-native/src/icons/WarningCircle";
import { WifiSlashIcon } from "phosphor-react-native/src/icons/WifiSlash";
import { XIcon } from "phosphor-react-native/src/icons/X";

import type { GlyphName } from "@/utils/theme/dimension-style";

/**
 * Every key of `ICONS_PH` in `docs/design/ledge/parts.js` except the two-shapes
 * mark (`pair`), which is our own drawing. `cal` there is an alias of
 * `calendar`, not an icon.
 *
 * The v1 revision adds `minus` and `plus` (the steppers), `swap` (Today's swap
 * link) and `arrow` (the score delta, in place of a "→" glyph in a string), and
 * redraws `note` as the pencil on a page (`ICONS_PH.note` in the v1 parts).
 */
export type UiIconName =
  | "leaf"
  | "heart"
  | "zap"
  | "shield"
  | "compass"
  | "anchor"
  | "circle"
  | "calendar"
  | "user"
  | "check"
  | "flip"
  | "clock"
  | "star"
  | "chev"
  | "lock"
  | "back"
  | "mail"
  | "x"
  | "warn"
  | "offline"
  | "sparkle"
  | "bell"
  | "trophy"
  | "retry"
  | "calfill"
  | "userfill"
  | "chat"
  | "note"
  | "shuffle"
  | "minus"
  | "plus"
  | "swap"
  | "arrow";

export type IconName = GlyphName | UiIconName | "pair";

type IconProps = {
  name: IconName;
  /** Square, in points. */
  size?: number;
  /** A resolved colour — Phosphor draws in SVG, so a class name cannot reach it. */
  color: string;
};

/**
 * Phosphor, Fill for the six dimension glyphs, the star and the sparkle (and
 * the filled calendar, user and trophy, which exist to be the filled twin);
 * Bold for the rest, the circle included: the neutral glyph is a ring, as in
 * the reference. `pair` is ours.
 *
 * A `switch` that returns each element directly — React Compiler forbids
 * resolving a component into a variable during render.
 */
export function Icon({ name, size = 24, color }: IconProps): ReactElement {
  switch (name) {
    case "leaf":
      return <LeafIcon size={size} color={color} weight="fill" />;
    case "heart":
      return <HeartIcon size={size} color={color} weight="fill" />;
    case "lightning":
    case "zap":
      return <LightningIcon size={size} color={color} weight="fill" />;
    case "shield":
      return <ShieldIcon size={size} color={color} weight="fill" />;
    case "compass":
      return <CompassIcon size={size} color={color} weight="fill" />;
    case "anchor":
      return <AnchorIcon size={size} color={color} weight="fill" />;
    case "circle":
      return <CircleIcon size={size} color={color} weight="bold" />;
    case "star":
      return <StarIcon size={size} color={color} weight="fill" />;
    case "sparkle":
      return <SparkleIcon size={size} color={color} weight="fill" />;
    case "calfill":
      return <CalendarBlankIcon size={size} color={color} weight="fill" />;
    case "userfill":
      return <UserIcon size={size} color={color} weight="fill" />;
    case "trophy":
      return <TrophyIcon size={size} color={color} weight="fill" />;
    case "calendar":
      return <CalendarBlankIcon size={size} color={color} weight="bold" />;
    case "user":
      return <UserIcon size={size} color={color} weight="bold" />;
    case "chat":
      return <ChatCircleIcon size={size} color={color} weight="bold" />;
    case "note":
      return <NotePencilIcon size={size} color={color} weight="bold" />;
    case "minus":
      return <MinusIcon size={size} color={color} weight="bold" />;
    case "plus":
      return <PlusIcon size={size} color={color} weight="bold" />;
    case "swap":
      return <ArrowsLeftRightIcon size={size} color={color} weight="bold" />;
    case "arrow":
      return <ArrowRightIcon size={size} color={color} weight="bold" />;
    case "check":
      return <CheckIcon size={size} color={color} weight="bold" />;
    case "shuffle":
      return <ShuffleIcon size={size} color={color} weight="bold" />;
    case "flip":
      return <ArrowsCounterClockwiseIcon size={size} color={color} weight="bold" />;
    case "clock":
      return <ClockIcon size={size} color={color} weight="bold" />;
    case "chev":
      return <CaretRightIcon size={size} color={color} weight="bold" />;
    case "lock":
      return <LockIcon size={size} color={color} weight="bold" />;
    case "back":
      return <CaretLeftIcon size={size} color={color} weight="bold" />;
    case "mail":
      return <EnvelopeIcon size={size} color={color} weight="bold" />;
    case "x":
      return <XIcon size={size} color={color} weight="bold" />;
    case "warn":
      return <WarningCircleIcon size={size} color={color} weight="bold" />;
    case "offline":
      return <WifiSlashIcon size={size} color={color} weight="bold" />;
    case "bell":
      return <BellIcon size={size} color={color} weight="bold" />;
    case "retry":
      return <ArrowClockwiseIcon size={size} color={color} weight="bold" />;
    case "pair":
      // The two-shapes mark, as drawn in `ICONS_PH.pair`.
      return (
        <Svg width={size} height={size} viewBox="0 0 256 256" fill="none">
          <SvgCircle cx={96} cy={128} r={60} stroke={color} strokeWidth={24} />
          <SvgCircle cx={160} cy={128} r={60} stroke={color} strokeWidth={24} />
        </Svg>
      );
  }
}
