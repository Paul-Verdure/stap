import type {
  LifeContextsResponse,
  ProfileResponse,
  ProfileUpdateRequest,
  TodayResponse,
} from "@stap/core/api-types";
import type { Locale } from "@stap/core/locales";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type UseQueryResult,
} from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import { apiFetch } from "./api";

/** Every query key in one place, so invalidations cannot drift from reads. */
export const queryKeys = {
  today: () => ["today"] as const,
  profile: () => ["profile"] as const,
  lifeContexts: (locale: Locale) => ["life-contexts", locale] as const,
};

export const todayQuery = () =>
  queryOptions({
    queryKey: queryKeys.today(),
    queryFn: () => apiFetch<TodayResponse>("/api/v1/today"),
  });

/** The onboarding's life-context catalog, localized. Public endpoint. */
export const lifeContextsQuery = (locale: Locale) =>
  queryOptions({
    queryKey: queryKeys.lifeContexts(locale),
    queryFn: () =>
      apiFetch<LifeContextsResponse>(`/api/v1/life-contexts?locale=${locale}`, {}, { auth: false }),
    staleTime: Infinity,
  });

export const profileQuery = () =>
  queryOptions({
    queryKey: queryKeys.profile(),
    queryFn: () => apiFetch<ProfileResponse>("/api/v1/profile"),
  });

/**
 * Save some settings. The answer is the stored profile, so the cache only
 * ever shows what the server kept. Today carries the UI locale the whole app
 * reads (see i18n.tsx): patching it switches the language at once, and the
 * refetch brings the phrase's texts in that language.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (update: ProfileUpdateRequest) =>
      apiFetch<ProfileResponse>("/api/v1/profile", {
        method: "PATCH",
        body: JSON.stringify(update),
      }),
    onSuccess: async (profile) => {
      // A read started before the write must not land on top of it.
      await Promise.all([
        queryClient.cancelQueries({ queryKey: queryKeys.profile() }),
        queryClient.cancelQueries({ queryKey: queryKeys.today() }),
      ]);
      queryClient.setQueryData(profileQuery().queryKey, profile);
      queryClient.setQueryData(todayQuery().queryKey, (today) =>
        today && {
          ...today,
          user: { ...today.user, locale: profile.locale, reminderTime: profile.reminderTime },
        },
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.today() });
    },
  });
}

export function useToday() {
  return useQuery(todayQuery());
}

/**
 * Refetch stale data when a screen regains focus (tab switch, back
 * navigation). App-level focus is handled by the focusManager instead.
 */
export function useRefreshOnFocus(query: Pick<UseQueryResult, "refetch" | "isStale">) {
  const first = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      if (query.isStale) void query.refetch();
    }, [query]),
  );
}
