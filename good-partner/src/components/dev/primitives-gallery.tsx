/**
 * __DEV__ gallery of the design system's primitives, drawn in every family,
 * state and size they come in — the place to judge a primitive on device
 * before any screen uses it. Opened from the UI capture list
 * (`primitives.all`). Dev-only copy: none of these strings ship.
 */
import { useEffect, useRef, useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ThemedText } from "@/components/themed-text";
import { AppleButton } from "@/components/ui/apple-button";
import { Button } from "@/components/ui/button";
import { GoogleButton } from "@/components/ui/google-button";
import { IconButton } from "@/components/ui/icon-button";
import { Ledge } from "@/components/ui/ledge";
import { FAMILY, FamilyNames } from "@/utils/theme/family";

const THREE_LINES =
  "Put your phone in another room for dinner tonight, and tell them why before you sit down, so the quiet reads as a gift.";
/** Exactly 60 characters. */
const SIXTY = "Ask what made them laugh today and then hear the whole story";

const INTENTS = ["primary", "success", "destructive", "neutral"] as const;
const VARIANTS = ["filled", "outline", "text"] as const;

/** A button that loads for `ms` after a press, so `button-loading` can be felt:
 *  under `Motion.delay.spinner` nothing shows, over it the spinner replaces the label. */
function LoadingDemo({ ms, label }: { ms: number; label: string }) {
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  return (
    <Button
      loading={loading}
      onPress={() => {
        setLoading(true);
        timer.current = setTimeout(() => setLoading(false), ms);
      }}
    >
      {label}
    </Button>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <ThemedText
      type="overline"
      className="mb-3 mt-8 text-content-muted dark:text-content-muted-dark"
    >
      {children}
    </ThemedText>
  );
}

export function PrimitivesGallery() {
  const insets = useSafeAreaInsets();
  // Shows the last piece that fired `onPress`: a drag-off must leave it
  // unchanged, and a tap just outside the 32px piece must name it.
  const [last, setLast] = useState("nothing yet");
  const press = (name: string) => () => setLast(name);

  return (
    <View className="flex-1 bg-canvas dark:bg-canvas-dark">
      {/* Pinned, so a press anywhere down the page can be read without scrolling. */}
      <View
        className="border-b-2 border-border px-6 pb-3 dark:border-border-dark"
        style={{ paddingTop: insets.top + 8 }}
      >
        <ThemedText type="heading">Primitives</ThemedText>
        <ThemedText
          type="caption"
          testID="primitives-last-press"
          className="mt-1 text-content-muted dark:text-content-muted-dark"
        >
          Last press: {last}
        </ThemedText>
      </View>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingBottom: insets.bottom + 120,
          paddingHorizontal: 24,
        }}
      >
        <ThemedText type="subhead" className="mt-6">
          Ledge
        </ThemedText>

        <Heading>Families · solid, soft</Heading>
        <View className="gap-3">
          {FamilyNames.map((family) => (
            <View key={family} className="flex-row gap-3">
              <Ledge
                family={family}
                tone="solid"
                onPress={press(`${family} solid`)}
                className="flex-1"
                faceClassName="px-4 py-3"
              >
                <ThemedText type="label" className={FAMILY[family].onText}>
                  {family}
                </ThemedText>
              </Ledge>
              <Ledge
                family={family}
                tone="soft"
                onPress={press(`${family} soft`)}
                className="flex-1"
                faceClassName="px-4 py-3"
              >
                <ThemedText type="label" className={FAMILY[family].inkText}>
                  {family}
                </ThemedText>
              </Ledge>
            </View>
          ))}
        </View>

        <Heading>States</Heading>
        <View className="gap-3">
          <Ledge
            onPress={press("rest")}
            haptic="select"
            faceClassName="p-[14px]"
          >
            <ThemedText type="body">Rest</ThemedText>
          </Ledge>
          <Ledge
            selected
            onPress={press("selected")}
            haptic="select"
            accessibilityRole="radio"
            accessibilityState={{ selected: true }}
            faceClassName="p-[14px]"
          >
            <ThemedText type="body">
              Selected — stays raised, still travels
            </ThemedText>
          </Ledge>
          <Ledge dimmed onPress={press("dimmed")} faceClassName="p-[14px]">
            <ThemedText type="body">
              Dimmed — travels, fires, no haptic
            </ThemedText>
          </Ledge>
          <Ledge disabled onPress={press("disabled")} faceClassName="p-[14px]">
            <ThemedText type="body">Disabled — never moves</ThemedText>
          </Ledge>
          <Ledge faceClassName="p-[14px]">
            <ThemedText type="body">Static — no slab, no travel</ThemedText>
          </Ledge>
          <Ledge family="action" tone="solid" faceClassName="p-[14px]">
            <ThemedText type="body" className={FAMILY.action.onText}>
              Static solid
            </ThemedText>
          </Ledge>
        </View>

        <Heading>Depths · sm 4, control 6, card 10</Heading>
        <View className="flex-row gap-3">
          <Ledge
            family="action"
            tone="solid"
            depth="sm"
            onPress={press("depth sm")}
            className="flex-1"
            faceClassName="items-center py-4"
          >
            <ThemedText type="label" className={FAMILY.action.onText}>
              sm
            </ThemedText>
          </Ledge>
          <Ledge
            family="action"
            tone="solid"
            depth="control"
            onPress={press("depth control")}
            className="flex-1"
            faceClassName="items-center py-4"
          >
            <ThemedText type="label" className={FAMILY.action.onText}>
              control
            </ThemedText>
          </Ledge>
          <Ledge
            family="action"
            tone="solid"
            depth="card"
            onPress={press("depth card")}
            className="flex-1"
            faceClassName="items-center py-4"
          >
            <ThemedText type="label" className={FAMILY.action.onText}>
              card
            </ThemedText>
          </Ledge>
        </View>

        <Heading>Button shape · 56 high, radius 24</Heading>
        <View className="gap-3">
          <Ledge
            family="action"
            tone="solid"
            radius="button"
            haptic="press"
            onPress={press("continue")}
            testID="primitives-continue"
            faceClassName="min-h-14 items-center justify-center px-4"
          >
            <ThemedText type="button" className={FAMILY.action.onText}>
              Continue
            </ThemedText>
          </Ledge>
          <Ledge
            family="done"
            tone="solid"
            radius="button"
            haptic="press"
            onPress={press("mark done")}
            faceClassName="min-h-14 items-center justify-center px-4"
          >
            <ThemedText type="button" className={FAMILY.done.onText}>
              Mark as done
            </ThemedText>
          </Ledge>
        </View>

        <Heading>Long labels</Heading>
        <View className="gap-3">
          <Ledge
            onPress={press("three lines")}
            testID="primitives-three-lines"
            faceClassName="p-[14px]"
          >
            <ThemedText type="body">{THREE_LINES}</ThemedText>
          </Ledge>
          <View className="flex-row gap-3">
            <Ledge
              family="action"
              tone="soft"
              onPress={press("sixty")}
              className="flex-1"
              faceClassName="p-[14px]"
            >
              <ThemedText type="label" className={FAMILY.action.inkText}>
                {SIXTY}
              </ThemedText>
            </Ledge>
            {/* Stretched to its taller neighbour: the face grows, the slab
                still shows only its depth. */}
            <Ledge
              family="done"
              tone="solid"
              radius="button"
              onPress={press("stretched")}
              className="flex-1"
              faceClassName="justify-center p-[14px]"
            >
              <ThemedText type="label" className={FAMILY.done.onText}>
                Stretched by its row
              </ThemedText>
            </Ledge>
          </View>
          <Ledge
            family="done"
            tone="solid"
            radius="pill"
            depth="sm"
            haptic="select"
            onPress={press("sixty pill")}
            faceClassName="px-6 py-2"
          >
            <ThemedText type="caption" className={FAMILY.done.onText}>
              {SIXTY}
            </ThemedText>
          </Ledge>
        </View>

        <Heading>32px piece · hitSlop to 44</Heading>
        <View className="flex-row items-center gap-3">
          <Ledge
            family="neutral"
            tone="soft"
            depth="sm"
            radius="pill"
            haptic="select"
            onPress={press("32px pill")}
            testID="primitives-small-piece"
            faceClassName="h-7 justify-center px-3"
          >
            <ThemedText type="caption">32px</ThemedText>
          </Ledge>
          <ThemedText
            type="caption"
            className="flex-1 text-content-muted dark:text-content-muted-dark"
          >
            Face 28 + slab 4. Tap 6pt above or below it and it still fires.
          </ThemedText>
        </View>

        <ThemedText type="subhead" className="mt-10">
          Buttons
        </ThemedText>

        <Heading>Intent × variant</Heading>
        <View className="gap-1">
          {INTENTS.map((intent) => (
            <View key={intent} className="gap-1">
              {VARIANTS.map((variant) => (
                <Button
                  key={variant}
                  intent={intent}
                  variant={variant}
                  onPress={press(`${intent} ${variant}`)}
                >
                  {`${intent} · ${variant}`}
                </Button>
              ))}
            </View>
          ))}
        </View>

        <Heading>Filled · disabled, dimmed, loading</Heading>
        <View className="gap-1">
          {INTENTS.map((intent) => (
            <View key={intent} className="gap-1">
              <Button
                intent={intent}
                disabled
                onPress={press(`${intent} disabled`)}
              >
                {`${intent} · disabled`}
              </Button>
              <Button
                intent={intent}
                dimmed
                onPress={press(`${intent} dimmed`)}
              >
                {`${intent} · dimmed`}
              </Button>
              <Button intent={intent} loading onPress={press(`${intent} loading`)}>
                {`${intent} · loading`}
              </Button>
            </View>
          ))}
        </View>

        <Heading>Loading · tap, 100 ms vs 1.5 s</Heading>
        <View className="gap-1">
          <LoadingDemo ms={100} label="Fast write: no spinner" />
          <LoadingDemo ms={1500} label="Slow write: spinner after 150 ms" />
        </View>

        <Heading>Three-line label · icon</Heading>
        <View className="gap-1">
          <Button onPress={press("three-line button")}>{THREE_LINES}</Button>
          <Button
            variant="outline"
            icon={<ThemedText type="button">+</ThemedText>}
            onPress={press("icon left")}
          >
            Icon on the left
          </Button>
        </View>

        <Heading>Sign-in stack · Apple, Google, filled</Heading>
        <View>
          {Platform.OS === "ios" ? (
            <AppleButton onPress={press("apple")} />
          ) : null}
          <GoogleButton label="Continue with Google" onPress={press("google")} />
          <Button onPress={press("stack filled")}>Continue with email</Button>
        </View>

        <Heading>IconButton · on paper, on navy</Heading>
        <View className="flex-row items-start gap-6">
          <IconButton
            name="back"
            accessibilityLabel="Back"
            onPress={press("icon back")}
          />
          <IconButton
            name="x"
            accessibilityLabel="Close"
            onPress={press("icon close")}
          />
          <View className="flex-row items-start gap-[24px] rounded-card bg-navy p-[16px]">
            <IconButton
              onNavy
              name="back"
              accessibilityLabel="Back"
              onPress={press("icon back navy")}
            />
            <IconButton
              onNavy
              name="x"
              accessibilityLabel="Close"
              onPress={press("icon close navy")}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
