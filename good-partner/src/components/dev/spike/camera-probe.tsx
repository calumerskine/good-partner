import { useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors } from "@/theme";
import { fieldClasses, fieldInputStyleSingle } from "@/components/onboarding/inputs/field";
import { useFrameMeter } from "./frame-meter";
import { SpikeShell, Toggle } from "./spike-shell";

/** Probe-local: stretches a move so a finger can land mid-move. Not a motion value. */
const SLOW = 4;
/** effects-table.js TOK `cam-lean`: "scale 1.045 about the track, 1140 ms", there and back. */
const LEAN_MS = 1140;
const ROWS = Array.from({ length: 40 }, (_, i) => i + 1);

/**
 * DEVICE SPIKE probe 1 — the camera (spec §15: "Does a region containing a
 * ScrollView or a focused TextInput behave under a camera transform?").
 *
 * Two regions side by side in one world view, moved by ONE transform: a pan
 * with the 6% pull-out of `Motion.camera.pan`, and the 4.5% `lean`. Each
 * region holds a field and a long scroll of tappable rows; the last row hit is
 * shown, so a touch landing on the wrong row (hit-testing off under the
 * transform) is visible. "Hold mid" stops the pan at half-way and zoomed out.
 */
export function CameraProbe({ onBack }: { onBack: () => void }) {
  const meter = useFrameMeter();
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [target, setTarget] = useState<0 | 1>(0);
  const [holdMid, setHoldMid] = useState(false);
  const [slow, setSlow] = useState(false);
  const [hit, setHit] = useState("none yet");

  // 0 = region A on screen, 1 = region B.
  const pos = useSharedValue(0);
  const lean = useSharedValue(1);
  const w = useSharedValue(0);

  const worldStyle = useAnimatedStyle(() => {
    const p = pos.get();
    const width = w.get();
    const pull = Motion.camera.pan.pull * 4 * p * (1 - p);
    const k = lean.get() * (1 - pull);
    // The world is 2w wide and RN scales it about its own centre (x = w).
    // Put world point c = w/2 + p·w at the screen's centre (w/2).
    const c = width / 2 + p * width;
    return {
      transform: [{ translateX: width / 2 - width - (c - width) * k }, { scale: k }],
    };
  });

  const ms = Motion.camera.pan.ms * (slow ? SLOW : 1);

  const pan = () => {
    const to = target === 0 ? 1 : 0;
    setTarget(to);
    pos.set(
      withTiming(holdMid ? 0.5 : to, { duration: holdMid ? ms / 2 : ms, easing: Motion.easing.inOut }),
    );
  };

  const doLean = () => {
    const half = LEAN_MS / 2;
    lean.set(
      withSequence(
        withTiming(Motion.camera.lean, { duration: half, easing: Motion.easing.inOut }),
        withTiming(1, { duration: half, easing: Motion.easing.inOut }),
      ),
    );
  };

  return (
    <SpikeShell
      title="1 · Camera: scroll, type, hit-test under one transform"
      note={`Last row hit: ${hit}. Scroll and type at rest, then mid-pan (Slow, or Hold mid). Does the right row light up, does the caret follow?`}
      meter={meter}
      onBack={onBack}
      onReplay={pan}
      controls={
        <>
          <Toggle label="Lean" value="play" onPress={doLean} />
          <Toggle label="Hold mid" value={holdMid ? "on" : "off"} onPress={() => setHoldMid(!holdMid)} />
          <Toggle label="Speed" value={slow ? `×${SLOW} slow` : "real"} onPress={() => setSlow(!slow)} />
        </>
      }
    >
      <View
        className="flex-1"
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setSize({ w: width, h: height });
          w.set(width);
        }}
      >
        {size.w > 0 ? (
          <Animated.View
            style={[{ position: "absolute", left: 0, top: 0, width: size.w * 2, height: size.h, flexDirection: "row" }, worldStyle]}
          >
            {(["A", "B"] as const).map((region) => (
              <View key={region} style={{ width: size.w, height: size.h }} className="p-4">
                <ThemedText type="heading">Region {region}</ThemedText>
                <View className="my-3">
                  <TextInput
                    placeholder={`Type in ${region}`}
                    placeholderTextColor={Colors[scheme].contentMuted}
                    style={fieldInputStyleSingle}
                    className={fieldClasses({})}
                  />
                </View>
                <ScrollView className="flex-1 rounded-card border border-border dark:border-border-dark">
                  {ROWS.map((n) => (
                    <Pressable
                      key={n}
                      onPress={() => setHit(`${region} · row ${n}`)}
                      className="border-b border-border px-4 py-3 active:bg-action-soft dark:border-border-dark dark:active:bg-action-soft-dark"
                    >
                      <ThemedText>
                        {region} · row {n}
                      </ThemedText>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ))}
          </Animated.View>
        ) : null}
      </View>
    </SpikeShell>
  );
}
