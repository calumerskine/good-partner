import { View } from "react-native";
import { Screen } from "@/components/screen";
import { useRegionHeading } from "@/components/stage/region";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { MarkArt } from "@/components/ui/mark-art";

/** The three optional lines a CMS-authored state carries. */
type ScreenState = { heading?: string; body?: string; cta?: string };

export type StateViewProps = {
  /** `plain`: the mark with no badge (Today's missing action). */
  kind: "error" | "offline" | "empty" | "plain";
  heading: string;
  body?: string;
  action?: { label: string; onPress: () => void; loading?: boolean };
  /** An inline line under the action: a retry that failed again, say. */
  notice?: string;
};

/**
 * `stateView` in the reference: the mark with its badge, one heading, one
 * line, one action. Left-aligned like every other screen, and sized to its
 * content, so it sits inside a screen, a card or a region of the table.
 */
export function StateView({ kind, heading, body, action, notice }: StateViewProps) {
  const headingRef = useRegionHeading();
  return (
    <View className="items-start gap-[20px]">
      <MarkArt kind={kind} />
      <View className="gap-[4px]">
        <ThemedText ref={headingRef} type="heading" accessibilityRole="header">
          {heading}
        </ThemedText>
        {body ? (
          <ThemedText
            type="body"
            className="text-content-muted dark:text-content-muted-dark"
          >
            {body}
          </ThemedText>
        ) : null}
      </View>
      {action ? (
        <Button
          variant="outline"
          intent="neutral"
          loading={action.loading}
          onPress={action.onPress}
        >
          {action.label}
        </Button>
      ) : null}
      {notice ? (
        <ThemedText
          type="caption"
          role="alert"
          className="text-content-muted dark:text-content-muted-dark"
        >
          {notice}
        </ThemedText>
      ) : null}
    </View>
  );
}

type StateScreenProps = {
  kind: StateViewProps["kind"];
  /** CMS copy. May be missing entirely, or missing individual fields. */
  state?: ScreenState;
  /** Local copy used per-field wherever the CMS has nothing. */
  fallback: ScreenState;
  /** Omit to render without a button. */
  onPress?: () => void;
  loading?: boolean;
};

/**
 * A `StateView` that is the whole screen, with its copy resolved the way every
 * screen does it: field by field from the CMS, then the local fallback, so a
 * partly filled document can never render a blank page.
 */
export function StateScreen({
  kind,
  state,
  fallback,
  onPress,
  loading,
}: StateScreenProps) {
  const heading = state?.heading ?? fallback.heading;
  const body = state?.body ?? fallback.body;
  const cta = state?.cta ?? fallback.cta;

  return (
    <Screen padding={{ top: 32 }}>
      <View className="flex-1 justify-center">
        <StateView
          kind={kind}
          heading={heading ?? ""}
          body={body}
          action={cta && onPress ? { label: cta, onPress, loading } : undefined}
        />
      </View>
    </Screen>
  );
}
