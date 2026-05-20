import { NativeTabs } from "expo-router/unstable-native-tabs";

export default function AppTabs() {
  return (
    <NativeTabs
    // backgroundColor={colors.background}
    // indicatorColor={colors.backgroundElement}
    // labelStyle={{ selected: { color: colors.text } }}
    >
      <NativeTabs.Trigger name="today">
        <NativeTabs.Trigger.Icon
          src={require("@/assets/calendar.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Icon
          src={require("@/assets/user.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>Profile</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="programs">
        <NativeTabs.Trigger.Icon
          src={require("@/assets/book-open.png")}
          renderingMode="template"
        />
        <NativeTabs.Trigger.Label>Programs</NativeTabs.Trigger.Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
