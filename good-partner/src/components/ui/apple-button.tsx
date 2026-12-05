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
};

/**
 * Apple's own button — it carries the required logo and typography, which a
 * hand-rolled one would have to reproduce to pass review. iOS only; the caller
 * is responsible for not rendering it elsewhere.
 */
export function AppleButton({ onPress, loading, type = "signIn" }: AppleButtonProps) {
  const scheme = useColorScheme();

  return (
    <View
      pointerEvents={loading ? "none" : "auto"}
      // The same footprint as a filled button's slab, so a stack keeps its rhythm.
      style={{ opacity: loading ? 0.5 : 1, marginBottom: Depth.control }}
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
