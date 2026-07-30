import { TextInput } from "react-native";
import { Colors } from "@/theme";
import { useColorScheme } from "@/hooks/use-color-scheme";

type Props = {
  value: number | undefined;
  onChange: (value: number) => void;
};

export function NumberInput({ value, onChange }: Props) {
  const scheme = useColorScheme();
  const placeholderColor =
    scheme === "dark" ? Colors.dark.contentMuted : Colors.light.contentMuted;

  return (
    <TextInput
      className="bg-canvas dark:bg-canvas-dark text-content dark:text-content-dark border border-border dark:border-border-dark rounded-lg px-4 py-6"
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
      placeholder="Enter a number"
      placeholderTextColor={placeholderColor}
    />
  );
}
