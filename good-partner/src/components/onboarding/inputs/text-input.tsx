import { useState } from "react";
import { View, TextInput as RNTextInput } from "react-native";
import { Colors } from "@/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { FieldError, fieldClasses, fieldInputStyle } from "./field";

type Props = {
  value: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
  /** A validation message: turns the border `danger` and shows under the field. */
  error?: string;
};

export function TextInput({ value, onChange, placeholder, error }: Props) {
  const scheme = useColorScheme();
  const [focused, setFocused] = useState(false);
  const placeholderColor =
    scheme === "dark" ? Colors.dark.contentMuted : Colors.light.contentMuted;

  return (
    <View>
      <RNTextInput
        // The one field that isn't a single line — an open-text answer wants
        // room to write in, so it overrides the shared minimum.
        className={fieldClasses({ focused, error: !!error }, "min-h-[120px]")}
        multiline={true}
        textAlignVertical="top"
        style={fieldInputStyle}
        value={value ?? ""}
        onChangeText={onChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={placeholder}
        placeholderTextColor={placeholderColor}
      />
      <FieldError message={error} />
    </View>
  );
}
