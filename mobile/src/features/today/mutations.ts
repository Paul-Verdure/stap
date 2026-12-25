import type {
  ChallengeRequest,
  TodayResponse,
  ValidateChallengeRequest,
} from "@stap/core/api-types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "use-intl";

import { apiFetch, isApiError } from "@/lib/api";
import { queryKeys } from "@/lib/queries";

/**
 * A transition of today's challenge. The server answers with the refreshed
 * /today body, which replaces the cached one: every screen, the offline copy
 * and the reminders (lib/daily-sync.ts) follow from that single write.
 */
function useChallengeMutation<Body extends ChallengeRequest>(
  action: "prepare" | "validate" | "no-chance",
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: Body) =>
      apiFetch<TodayResponse>(`/api/v1/challenge/${action}`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
    // A refetch already under way would land afterwards with the old state.
    onMutate: () => queryClient.cancelQueries({ queryKey: queryKeys.today() }),
    onSuccess: (today) => {
      queryClient.setQueryData(queryKeys.today(), today);
    },
    onError: (error) => {
      if (isApiError(error, "challenge_expired")) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.today() });
      }
    },
  });
}

export const usePrepare = () => useChallengeMutation<ChallengeRequest>("prepare");
export const useNoChance = () => useChallengeMutation<ChallengeRequest>("no-chance");
export const useValidate = () => useChallengeMutation<ValidateChallengeRequest>("validate");

/** What to tell the user about a failed transition; null when none failed. */
export function useChallengeError(error: unknown, fallback?: string): string | null {
  const t = useTranslations("Native.challenge");
  if (!error) return null;
  if (isApiError(error, "network_error")) return t("offlineAction");
  if (isApiError(error, "challenge_expired")) return t("expired");
  return fallback ?? t("error");
}
