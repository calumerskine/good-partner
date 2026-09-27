import { useState } from "react";
import { TextInput } from "react-native";
import { Colors } from "@/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { fieldClasses } from "./field";

type Props = {
  value: number | undefined;
  onChange: (value: number) => void;
  placeholder?: string;
};

export function NumberInput({ value, onChange, placeholder }: Props) {
  const scheme = useColorScheme();
  const [focused, setFocused] = useState(false);
  const placeholderColor =
    scheme === "dark" ? Colors.dark.contentMuted : Colors.light.contentMuted;

  return (
    <TextInput
      className={fieldClasses(focused, "tabular-nums")}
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
      placeholder={placeholder}
      placeholderTextColor={placeholderColor}
    />
  );
}
