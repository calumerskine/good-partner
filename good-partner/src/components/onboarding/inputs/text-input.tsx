import { TextInput as RNTextInput, StyleSheet } from "react-native";
import { TokenHex } from "@/constants/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";

type Props = {
  value: string | undefined;
  onChange: (value: string) => void;
  placeholder?: string;
};

export function TextInput({ value, onChange, placeholder }: Props) {
  const scheme = useColorScheme();
  const placeholderColor =
    scheme === "dark" ? TokenHex.dark.contentMuted : TokenHex.light.contentMuted;

  return (
    <RNTextInput
      className="bg-canvas dark:bg-canvas-dark text-content dark:text-content-dark border border-border dark:border-border-dark rounded-lg px-4 py-4"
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
