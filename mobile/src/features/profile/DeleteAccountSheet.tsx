import type { AccountDeletedResponse } from "@stap/core/api-types";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { apiFetch, isApiError } from "@/lib/api";
import { Body, Card, Cta, ErrorText, TextField, Title } from "@/ui";

import { Sheet } from "./SettingSheet";

/**
 * Account deletion, confirmed by typing the word, as on the web. Cancel is the
 * loud button; the delete one stays quiet and disabled until the word matches.
 */
export function DeleteAccountSheet({
  onClose,
  onDeleted,
}: {
  onClose: () => void;
  onDeleted: () => void;
}) {
  const t = useTranslations("Profile.account.delete");
  const tNative = useTranslations("Native.profile");
  const [typed, setTyped] = useState("");
  const word = t("word");
  const remove = useMutation({
    mutationFn: () => apiFetch<AccountDeletedResponse>("/api/v1/account", { method: "DELETE" }),
    onSuccess: onDeleted,
  });
  const close = () => {
    if (!remove.isPending) onClose();
  };

  return (
    <Sheet onClose={close}>
      <Title level={2}>{t("title")}</Title>
      <Body>{t("subtitle")}</Body>
      <Card>
        <Body>{t("lossIntro")}</Body>
        <Body muted>• {t("loss1")}</Body>
        <Body muted>• {t("loss2")}</Body>
        <Body muted>• {t("loss3")}</Body>
      </Card>
      <Body muted>{tNative("deleteHint")}</Body>
      <Body>{t("confirmLabel", { word })}</Body>
      <TextField
        label={t("confirmLabel", { word })}
        placeholder={word}
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect={false}
        value={typed}
        onChangeText={setTyped}
      />
      {remove.isError && (
        <ErrorText>
          {/* No answer is not a "no": the server may have gone through with it. */}
          {isApiError(remove.error, "network_error") ? tNative("deleteUnconfirmed") : t("error")}
        </ErrorText>
      )}
      <Cta label={t("cancel")} variant="ink" disabled={remove.isPending} onPress={close} />
      <Cta
        label={t("confirm")}
        variant="ghost"
        disabled={typed.trim() !== word}
        loading={remove.isPending}
        onPress={() => remove.mutate()}
      />
    </Sheet>
  );
}
