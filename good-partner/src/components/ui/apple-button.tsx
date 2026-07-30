import * as AppleAuthentication from "expo-apple-authentication";
import { View } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Radii } from "@/theme";
import { ButtonHeight } from "./button";

type AppleButtonProps = {
  onPress: () => void;
  loading?: boolean;
};

/**
 * Apple's own button — it carries the required logo and typography, which a
 * hand-rolled one would have to reproduce to pass review. iOS only; the caller
 * is responsible for not rendering it elsewhere.
 */
export function AppleButton({ onPress, loading }: AppleButtonProps) {
  const scheme = useColorScheme();

  return (
    <View
      pointerEvents={loading ? "none" : "auto"}
      style={{ opacity: loading ? 0.5 : 1 }}
    >
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
        buttonStyle={
          scheme === "dark"
            ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
            : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
        }
        // Apple's button sits directly above the Google one in the sign-in
        // stack, so it takes the system's height and radius rather than its
        // own — 48px at r16 next to 56px at r4 read as two different systems.
        cornerRadius={Radii.sm}
        style={{ width: "100%", height: ButtonHeight }}
        onPress={onPress}
      />
    </View>
  );
}
