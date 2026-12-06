import type { ReactNode } from "react";
import { View } from "react-native";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";

export type StubButton = { label: string; onPress: () => void; testID?: string };

/**
 * A feature slice's stand-in until it is built: its name, centred on the
 * canvas, with `testID="stub-<name>"`, and any buttons that walk the shell's
 * contract (close, purchase, continue). Dev text, not user-facing copy.
 */
export function StubLabel({
  name,
  buttons = [],
  children,
}: {
  name: string;
  buttons?: StubButton[];
  children?: ReactNode;
}) {
  return (
    <View
      testID={`stub-${name}`}
      className="flex-1 items-center justify-center gap-4 bg-canvas px-6 dark:bg-canvas-dark"
    >
      <ThemedText type="overline" className="text-content-muted dark:text-content-muted-dark">
        stub
      </ThemedText>
      <ThemedText type="subhead">{name}</ThemedText>
      {children}
      {buttons.map((b) => (
        <View key={b.label} testID={b.testID} className="self-stretch">
          <Button variant="outline" intent="neutral" onPress={b.onPress}>
            {b.label}
          </Button>
        </View>
      ))}
    </View>
  );
}
