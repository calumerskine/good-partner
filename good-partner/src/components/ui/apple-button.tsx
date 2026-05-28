import { Button } from "./button";

type AppleButtonProps = {
  onPress: () => void;
  loading?: boolean;
};

export function AppleButton({ onPress, loading }: AppleButtonProps) {
  return (
    <Button variant="filled" logo="apple" loading={loading} onPress={onPress}>
      Sign in with Apple
    </Button>
  );
}
