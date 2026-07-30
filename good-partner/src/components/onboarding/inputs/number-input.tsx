import { useState } from "react";
import { TextInput } from "react-native";
import { Colors } from "@/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { fieldClasses } from "./field";

type Props = {
  value: number | undefined;
  onChange: (value: number) => void;
};

export function NumberInput({ value, onChange }: Props) {
  const scheme = useColorScheme();
  const [focused, setFocused] = useState(false);
  const placeholderColor =
    scheme === "dark" ? Colors.dark.contentMuted : Colors.light.contentMuted;

  return (
    <TextInput
      // Mono: this is a figure, and it belongs to the same role as the day
      // numbers and durations everywhere else. Size is the field's, not the
      // figure's — it was `text-2xl`, which turned "how long have you been
      // together" into a display headline you typed into.
      className={fieldClasses(focused, "font-space-mono")}
      keyboardType="numeric"
      value={value !== undefined ? String(value) : ""}
      onChangeText={(text) => {
        if (text === "") {
          onChange(undefined as any);
          return;
        }
        const num = parseInt(text, 10);
        if (!isNaN(num)) onChange(num);
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      placeholder="Enter a number"
      placeholderTextColor={placeholderColor}
    />
  );
}
