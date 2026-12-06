import { useState } from "react";
import { TextInput, View } from "react-native";
import { Colors } from "@/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { FieldError, FieldFocusRing, fieldClasses, fieldInputStyleSingle } from "./field";
import { caretColors } from "@/theme/caret";

type Props = {
  value: number | undefined;
  onChange: (value: number) => void;
  placeholder?: string;
  /** A validation message: turns the border `danger` and shows under the field. */
  error?: string;
};

export function NumberInput({ value, onChange, placeholder, error }: Props) {
  const scheme = useColorScheme();
  const [focused, setFocused] = useState(false);
  const placeholderColor =
    scheme === "dark" ? Colors.dark.contentMuted : Colors.light.contentMuted;

  return (
    <View>
      {/* The field and its focus ring are one box; the message sits below. */}
      <View>
        <TextInput
          {...caretColors(scheme === "dark" ? Colors.dark : Colors.light)}
          className={fieldClasses({ error: !!error }, "tabular-nums")}
          style={fieldInputStyleSingle}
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
        <FieldFocusRing focused={focused} error={!!error} />
      </View>
      <FieldError message={error} />
    </View>
  );
}
