import type { LifeContextsResponse, TodayResponse } from "@stap/core/api-types";
import type { Locale } from "@stap/core/locales";
import { queryOptions, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useRef } from "react";

import { apiFetch } from "./api";

/** Every query key in one place, so invalidations cannot drift from reads. */
export const queryKeys = {
  today: () => ["today"] as const,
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
