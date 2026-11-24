import type { ReactNode } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { FrameReadout, type FrameMeter } from "./frame-meter";

/**
 * DEVICE SPIKE (Task 19) — throwaway. One probe's frame: a title row with the
 * way back, the probe filling the middle, and a bottom panel with the frame
 * readout, the probe's toggles and Replay.
 */
export function SpikeShell({
  title,
  note,
  meter,
  onBack,
  onReplay,
  controls,
  children,
}: {
  title: string;
  /** What to look for, one or two lines. */
  note: string;
  meter: FrameMeter;
  onBack: () => void;
  onReplay: () => void;
  controls?: ReactNode;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-canvas dark:bg-canvas-dark">
      <View
        className="flex-row items-center gap-4 border-b border-border px-5 pb-2 dark:border-border-dark"
        style={{ paddingTop: insets.top + 6 }}
      >
        <Pressable accessibilityLabel="Back to probes" onPress={onBack} hitSlop={12}>
          <ThemedText type="overline">‹ Probes</ThemedText>
        </Pressable>
        <ThemedText type="label" numberOfLines={1} className="flex-1">
          {title}
        </ThemedText>
      </View>
      <View className="flex-1 overflow-hidden">{children}</View>
      <View
        className="gap-2 border-t border-border bg-card px-5 pt-3 dark:border-border-dark dark:bg-card-dark"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
          {note}
        </ThemedText>
        <FrameReadout meter={meter} />
        {controls ? <View className="flex-row flex-wrap gap-2">{controls}</View> : null}
        <Button
          variant="filled"
          onPress={() => {
            meter.reset();
            onReplay();
          }}
        >
          Replay
        </Button>
      </View>
    </View>
  );
}

/**
 * A two-state switch for a probe option. Drawn as text on a constant ground,
 * not a background swap: that is the Android radius bug the tab bar hit.
 */
export function Toggle({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      onPress={onPress}
      hitSlop={6}
      className="min-h-[44px] justify-center rounded-pill border border-border-strong px-3 dark:border-border-strong-dark"
    >
      <ThemedText type="caption">
        {label}: <ThemedText type="overline">{value}</ThemedText>
      </ThemedText>
    </Pressable>
  );
}
