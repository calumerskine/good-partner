import { NativeTabs } from "expo-router/unstable-native-tabs";
import { Copy } from "@/constants/copy";
import { useAppConfig } from "@/hooks/use-app-config";

export default function AppTabs() {
  // AppShell blocks on this query before mounting tabs, so it is already
  // resolved here — the fallbacks only cover an outright fetch failure.
  const { data: config } = useAppConfig();
  const chrome = config?.chrome;

  return (
    <NativeTabs>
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
