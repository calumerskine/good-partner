import { Button } from "./button";

type GoogleButtonProps = {
  onPress: () => void;
  loading?: boolean;
};

export function GoogleButton({ onPress, loading }: GoogleButtonProps) {
  return (
    <Button variant="outline" logo="google" loading={loading} onPress={onPress}>
      Sign in with Google
    </Button>
  );
}
