import type { ProfileUpdateRequest } from "@stap/core/api-types";
import { useState, type ReactNode } from "react";
import { Modal } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useTranslations } from "use-intl";

import { useUpdateProfile } from "@/lib/queries";
import { Body, Cta, ErrorText, Screen, Title } from "@/ui";

/** The native sheet every Profile editor opens in. Mount it to open it. */
export function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <Modal animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {/* A modal is its own window: it needs its own insets. */}
      <SafeAreaProvider>
        <Screen keyboard>{children}</Screen>
      </SafeAreaProvider>
    </Modal>
  );
}

/**
 * Edit one setting: a local draft, then Save. The sheet closes once the server
 * has stored the value, and stays open with the draft if it has not.
 */
export function SettingSheet<T>({
  title,
  subtitle,
  initial,
  toUpdate,
  children,
  onClose,
}: {
  title: string;
  subtitle?: string;
  initial: T;
  /** The request for a draft, or null while it is not a valid choice. */
  toUpdate: (draft: T) => ProfileUpdateRequest | null;
  children: (draft: T, setDraft: (next: T) => void) => ReactNode;
  onClose: () => void;
}) {
  const t = useTranslations("Profile.setup");
  const [draft, setDraft] = useState(initial);
  const save = useUpdateProfile();
  const update = toUpdate(draft);
  const close = () => {
    if (!save.isPending) onClose();
  };

  return (
    <Sheet onClose={close}>
      <Title level={2}>{title}</Title>
      {subtitle && <Body muted>{subtitle}</Body>}
      {children(draft, setDraft)}
      {save.isError && <ErrorText>{t("saveError")}</ErrorText>}
      <Cta
        label={t("save")}
        loading={save.isPending}
        disabled={!update}
        onPress={() => update && save.mutate(update, { onSuccess: onClose })}
      />
      <Cta label={t("cancel")} variant="ghost" disabled={save.isPending} onPress={close} />
    </Sheet>
  );
}
