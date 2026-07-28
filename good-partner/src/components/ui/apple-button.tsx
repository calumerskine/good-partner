import * as AppleAuthentication from "expo-apple-authentication";
import { View } from "react-native";
import { useColorScheme } from "@/hooks/use-color-scheme";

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
        cornerRadius={16}
        style={{ width: "100%", height: 48 }}
        onPress={onPress}
      />
    </View>
  );
}
