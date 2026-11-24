import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "@/components/themed-text";
import { CameraProbe } from "./camera-probe";
import { CarryProbe } from "./carry-probe";
import { HitStopProbe } from "./hit-stop-probe";
import { LoadProbe } from "./load-probe";
import { ThreeDProbe } from "./three-d-probe";

/**
 * DEVICE SPIKE (plan Task 19) — throwaway, __DEV__ only. Five probes that
 * answer the spec's §15 on real hardware. Open from the dev "UI" chip, then
 * "Spike". Record results in the spec's §15 table; delete this folder once the
 * verdicts are in.
 */
const PROBES = [
  { id: "camera", title: "1 · Camera", body: "ScrollView and a focused TextInput under one pan / zoom transform." },
  { id: "3d", title: "2 · 3D", body: "Card flip, two-leaf hinge, four-page turn. Flat fallbacks to compare." },
  { id: "hit-stop", title: "3 · Hit-stop", body: "The stamp: one clock, two 70 ms freezes, press / thud / success." },
  { id: "load", title: "4 · Load", body: "54 (or 27) Skia confetti, the 34-piece welcome field and glow, 26 cascade Views." },
  { id: "carry", title: "5 · Carry", body: "Measure in one region, fly through the overlay to another during a pan." },
] as const;

type ProbeId = (typeof PROBES)[number]["id"];

export function SpikeIndex({ onClose }: { onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState<ProbeId | null>(null);
  const back = () => setOpen(null);

  if (open === "camera") return <CameraProbe onBack={back} />;
  if (open === "3d") return <ThreeDProbe onBack={back} />;
  if (open === "hit-stop") return <HitStopProbe onBack={back} />;
  if (open === "load") return <LoadProbe onBack={back} />;
  if (open === "carry") return <CarryProbe onBack={back} />;

  return (
    <View className="flex-1 bg-canvas dark:bg-canvas-dark" style={{ paddingTop: insets.top + 8 }}>
      <View className="flex-row items-center justify-between px-6 pb-4">
        <ThemedText type="heading">Device spike</ThemedText>
        <Pressable accessibilityLabel="Close device spike" onPress={onClose} hitSlop={12}>
          <ThemedText type="overline">Close</ThemedText>
        </Pressable>
      </View>
      <ThemedText type="caption" className="px-6 pb-4 text-content-muted dark:text-content-muted-dark">
        Run each on the oldest and newest phone to hand. Note worst frame, whether it looks right, and
        (probe 3) whether the haptics read as separate beats. Results go in spec §15.
      </ThemedText>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
        {PROBES.map((p) => (
          <Pressable
            key={p.id}
            accessibilityLabel={p.title}
            onPress={() => setOpen(p.id)}
            className="border-b border-border px-6 py-4 active:opacity-70 dark:border-border-dark"
          >
            <ThemedText type="label">{p.title}</ThemedText>
            <ThemedText type="caption" className="text-content-muted dark:text-content-muted-dark">
              {p.body}
            </ThemedText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
