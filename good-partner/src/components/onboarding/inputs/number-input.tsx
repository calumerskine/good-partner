import { TextInput } from "react-native";

type Props = {
  value: number | undefined;
  onChange: (value: number) => void;
};

export function NumberInput({ value, onChange }: Props) {
  return (
    <TextInput
      className="bg-canvas dark:bg-canvas-dark text-content dark:text-content-dark border border-canvas-subtle dark:border-canvas-subtle-dark rounded-lg px-4 py-6"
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
      placeholderTextColor="var(--color-content-muted-dark)"
    />
  );
}
