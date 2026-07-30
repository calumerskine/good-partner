import { useState } from "react";
import { TextInput as RNTextInput, StyleSheet } from "react-native";
import { Colors } from "@/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { fieldClasses } from "./field";

type Props = {
  value: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function TextInput({ value, onChange, placeholder }: Props) {
  const scheme = useColorScheme();
  const [focused, setFocused] = useState(false);
  const placeholderColor =
    scheme === "dark" ? Colors.dark.contentMuted : Colors.light.contentMuted;

  return (
    <RNTextInput
      className={fieldClasses(focused, "font-gabarito")}
      // The one field that isn't a single line — an open-text answer wants
      // room to write in, so it overrides the shared minimum.
      style={styles.input}
      multiline={true}
      textAlignVertical="top"
      value={value ?? ""}
      onChangeText={onChange}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      placeholder={placeholder}
      placeholderTextColor={placeholderColor}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 120,
  },
});
