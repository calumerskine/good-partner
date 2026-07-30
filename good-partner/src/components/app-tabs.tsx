import { NativeTabs } from "expo-router/unstable-native-tabs";
import { Copy } from "@/constants/copy";
import { useAppConfig } from "@/hooks/use-app-config";
import { useColorScheme } from "@/hooks/use-color-scheme";
import { Colors, Fonts } from "@/theme";

export default function AppTabs() {
  // AppShell blocks on this query before mounting tabs, so it is already
  // resolved here — the fallbacks only cover an outright fetch failure.
  const { data: config } = useAppConfig();
  const chrome = config?.chrome;

  // The bar is native, so none of this can come from a class name.
  const scheme = useColorScheme();
  const c = Colors[scheme === "dark" ? "dark" : "light"];

  return (
    /**
     * Untouched, this rendered as system chrome — a frosted grey bar with a
     * system-blue tint, under an app whose canvas is warm paper and whose only
     * cool note is the indigo accent. The bar is now that same paper, closed by
     * a hairline rule (`shadowColor` is the rule, not a drop shadow).
     *
     * Selected is ink rather than the accent: the accent is reserved for
     * progress and status, and selection everywhere else in the app is marked
     * by going to ink.
     */
    <NativeTabs
      backgroundColor={c.canvas}
      blurEffect="none"
      shadowColor={c.border}
      // Without this, iOS makes the bar transparent whenever the scroll view
      // is at its edge, dropping both the background and the hairline.
      disableTransparentOnScrollEdge
      iconColor={{ default: c.contentMuted, selected: c.content }}
      tintColor={c.content}
      labelStyle={{
        default: { fontFamily: Fonts.sans, fontSize: 11, color: c.contentMuted },
        selected: { fontFamily: Fonts.sansBold, fontSize: 11, color: c.content },
      }}
      // Android only, and the reason the bar looked untouched there: the
      // Material defaults are a tinted pill behind the icon and a purple ripple.
      indicatorColor={c.canvasSubtle}
      rippleColor={c.canvasSubtle}
    >
      <NativeTabs.Trigger name="today">
        {/* Metro resolves require() at build time — icons cannot come from the CMS. */}
        <NativeTabs.Trigger.Icon
          src={require("@/assets/calendar.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>
          {chrome?.todayTabLabel ?? Copy.chrome.todayTabLabel}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon
          src={require("@/assets/user.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>
          {chrome?.profileTabLabel ?? Copy.chrome.profileTabLabel}
        </NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
