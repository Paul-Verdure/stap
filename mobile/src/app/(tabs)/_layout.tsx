import { NativeTabs } from "expo-router/native-tabs";
import { useTranslations } from "use-intl";

import { colors } from "@/ui";

// The signed-in shell: platform tab bar (UITabBar / Material bottom nav).
export default function TabsLayout() {
  const t = useTranslations("Nav");
  return (
    <NativeTabs tintColor={colors.foreground} iconColor={colors.muted}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t("today")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "sun.max", selected: "sun.max.fill" }} md="today" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>{t("profile")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: "person.crop.circle", selected: "person.crop.circle.fill" }}
          md="account_circle"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
