import { useTranslations } from "use-intl";

import { signOut } from "@/lib/auth";
import { Body, Cta, Screen, Title } from "@/ui";

// Placeholder until the profile session: sign-out only.
export function ProfileScreen() {
  const t = useTranslations();
  return (
    <Screen edges={["top"]}>
      <Title>{t("Profile.title")}</Title>
      <Body muted>{t("Native.profile.placeholder")}</Body>
      <Cta label={t("Profile.account.signOut")} variant="ink" onPress={() => void signOut()} />
    </Screen>
  );
}
