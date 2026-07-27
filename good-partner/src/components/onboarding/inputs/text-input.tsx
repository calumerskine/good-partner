import { TextInput as RNTextInput, StyleSheet, useColorScheme } from "react-native";

type Props = {
  value: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function TextInput({ value, onChange, placeholder }: Props) {
  const scheme = useColorScheme();
  const placeholderColor = scheme === "dark" ? "#A1A1AA" : "#8E8E93";

  return (
    <RNTextInput
      className="bg-canvas dark:bg-canvas-dark text-content dark:text-content-dark border border-canvas-subtle dark:border-canvas-subtle-dark rounded-lg px-4 py-4"
      style={styles.input}
      multiline={true}
      textAlignVertical="top"
      value={value ?? ""}
      onChangeText={onChange}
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
