import * as AppleAuthentication from "expo-apple-authentication";
import { View } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Depth, Radii } from "@/theme";
import { ButtonHeight } from "./button";

type AppleButtonProps = {
  onPress: () => void;
  loading?: boolean;
  /** `signIn` (default): "Sign in with Apple". `continue`: "Continue with Apple", the account step's. */
  type?: "continue" | "signIn";
  /**
   * Dimmed, no press, and announced as a disabled button under `disabledLabel` (Apple's own button cannot be marked
   * disabled, so the wrapper speaks for it while it is off).
   */
  disabled?: boolean;
  disabledLabel?: string;
};

/**
 * Apple's own button — it carries the required logo and typography, which a
 * hand-rolled one would have to reproduce to pass review. iOS only; the caller
 * is responsible for not rendering it elsewhere.
 */
export function AppleButton({ onPress, loading, type = "signIn", disabled = false, disabledLabel }: AppleButtonProps) {
  const scheme = useColorScheme();
  const off = loading || disabled;

  return (
    <View
      pointerEvents={off ? "none" : "auto"}
      accessible={disabled}
      accessibilityRole={disabled ? "button" : undefined}
      accessibilityLabel={disabled ? disabledLabel : undefined}
      accessibilityState={disabled ? { disabled: true } : undefined}
      // The same footprint as a filled button's slab, so a stack keeps its rhythm.
      style={{ opacity: off ? 0.5 : 1, marginBottom: Depth.control }}
    >
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={
          type === "continue"
            ? AppleAuthentication.AppleAuthenticationButtonType.CONTINUE
            : AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN
        }
        buttonStyle={
          scheme === "dark"
            ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
            : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
        }
        // Apple's button sits directly above the Google one in the sign-in
        // stack, so it takes the buttons' height and radius, or the two read
        // as different systems.
        cornerRadius={Radii.button}
        style={{ width: "100%", height: ButtonHeight }}
        onPress={onPress}
      />
    </View>
  );
}
