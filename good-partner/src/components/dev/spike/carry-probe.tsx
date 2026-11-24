import { useRef, useState } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { ThemedText } from "@/components/themed-text";
import { Motion } from "@/constants/motion";
import { useFrameMeter } from "./frame-meter";
import { SpikeShell, Toggle } from "./spike-shell";

type Rect = { x: number; y: number; w: number; h: number };

const CARD = { w: 200, h: 120 };

function measure(ref: React.RefObject<View | null>): Promise<Rect> {
  return new Promise((resolve) => {
    const node = ref.current;
    if (!node) return resolve({ x: 0, y: 0, w: 0, h: 0 });
    node.measureInWindow((x, y, w, h) => resolve({ x, y, w, h }));
  });
}

/**
 * DEVICE SPIKE probe 5 — carry (spec §9: "objects that exist in two places
 * travel instead of being redrawn"; the bridge → Today hand-off).
 *
 * The card is measured in region A, the slot in region B, both in window
 * space. A copy flies through the overlay while the camera pans A → B, with
 * the real card and the slot's card held at opacity 0 until it lands. After
 * landing the slot is measured again and the miss is shown in px: anything
 * over 1px is a seam the eye will catch on a real hand-off.
 */
export function CarryProbe({ onBack }: { onBack: () => void }) {
  const meter = useFrameMeter();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [at, setAt] = useState<"A" | "B">("A");
  const [flying, setFlying] = useState(false);
  const [withPan, setWithPan] = useState(true);
  const [miss, setMiss] = useState("—");

  const cardRef = useRef<View>(null);
  const slotRef = useRef<View>(null);
  const overlayRef = useRef<View>(null);

  const pos = useSharedValue(0); // the camera: 0 = A, 1 = B
  const w = useSharedValue(0);
  const fly = useSharedValue(0);
  const from = useSharedValue<Rect>({ x: 0, y: 0, w: 0, h: 0 });
  const to = useSharedValue<Rect>({ x: 0, y: 0, w: 0, h: 0 });

  const worldStyle = useAnimatedStyle(() => {
    const p = pos.get();
    const width = w.get();
    const k = 1 - Motion.camera.pan.pull * 4 * p * (1 - p);
    const c = width / 2 + p * width;
    return { transform: [{ translateX: width / 2 - width - (c - width) * k }, { scale: k }] };
  });

  const copyStyle = useAnimatedStyle(() => {
    const q = fly.get();
    const a = from.get();
    const b = to.get();
    const lift = Math.sin(Math.PI * q);
    return {
      transform: [
        { translateX: a.x + (b.x - a.x) * q },
        { translateY: a.y + (b.y - a.y) * q - Motion.distance.deal * lift },
        // effects-table TOK `lift-card`: scale 1.04 at the top of the arc.
        { scale: 1 + 0.04 * lift },
      ],
    };
  });

  const landed = async () => {
    const [slot, overlay] = await Promise.all([measure(slotRef), measure(overlayRef)]);
    const b = to.get();
    const dx = slot.x - overlay.x - b.x;
    const dy = slot.y - overlay.y - b.y;
    setMiss(`dx ${dx.toFixed(1)} · dy ${dy.toFixed(1)} px`);
    setFlying(false);
  };

  const carry = async () => {
    if (flying) return;
    const going = at === "A" ? "B" : "A";
    const [card, slot, overlay] = await Promise.all([measure(cardRef), measure(slotRef), measure(overlayRef)]);
    const [src, dst] = at === "A" ? [card, slot] : [slot, card];
    // Where the destination will be once the camera has arrived: one screen
    // over, at zoom 1 (the pull-out is zero at both ends).
    const shift = withPan ? (going === "B" ? -size.w : size.w) : 0;
    from.set({ x: src.x - overlay.x, y: src.y - overlay.y, w: src.w, h: src.h });
    to.set({ x: dst.x - overlay.x + shift, y: dst.y - overlay.y, w: dst.w, h: dst.h });
    setFlying(true);
    setAt(going);
    const ms = Motion.camera.pan.ms;
    if (withPan) pos.set(withTiming(going === "B" ? 1 : 0, { duration: ms, easing: Motion.easing.inOut }));
    fly.set(0);
    fly.set(
      withTiming(1, { duration: ms, easing: Motion.easing.inOut }, (done) => {
        if (done) scheduleOnRN(landed);
      }),
    );
  };

  return (
    <SpikeShell
      title="5 · Carry: a card flown across a pan"
      note={`Landing miss: ${miss}. Watch for a jump when the copy hands back to the real card.`}
      meter={meter}
      onBack={onBack}
      onReplay={carry}
      controls={<Toggle label="Pan" value={withPan ? "with carry" : "off (carry only)"} onPress={() => setWithPan(!withPan)} />}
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
            <View style={{ width: size.w, height: size.h }} className="p-5">
              <ThemedText type="heading">Region A · bridge</ThemedText>
              <View className="mt-16 items-center">
                <View ref={cardRef} collapsable={false} style={{ width: CARD.w, height: CARD.h, opacity: at === "A" && !flying ? 1 : 0 }}>
                  <CarriedCard />
                </View>
              </View>
            </View>
            <View style={{ width: size.w, height: size.h }} className="p-5">
              <ThemedText type="heading">Region B · Today</ThemedText>
              <View className="mt-40 items-end pr-4">
                <View
                  ref={slotRef}
                  collapsable={false}
                  style={{ width: CARD.w, height: CARD.h }}
                  className="rounded-card border-2 border-dashed border-border-strong dark:border-border-strong-dark"
                >
                  <View style={{ flex: 1, opacity: at === "B" && !flying ? 1 : 0 }}>
                    <CarriedCard />
                  </View>
                </View>
              </View>
            </View>
          </Animated.View>
        ) : null}
        {/* The overlay: above the world, outside the camera. */}
        <View ref={overlayRef} collapsable={false} pointerEvents="none" className="absolute inset-0">
          {flying ? (
            <Animated.View style={[{ position: "absolute", left: 0, top: 0, width: CARD.w, height: CARD.h }, copyStyle]}>
              <CarriedCard />
            </Animated.View>
          ) : null}
        </View>
      </View>
    </SpikeShell>
  );
}

function CarriedCard() {
  return (
    <View className="flex-1 items-center justify-center rounded-card border-2 border-card-ledge bg-card dark:border-card-ledge-dark dark:bg-card-dark">
      <ThemedText type="label">Day 1</ThemedText>
    </View>
  );
}
