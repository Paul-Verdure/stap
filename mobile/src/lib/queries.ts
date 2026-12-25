import type { LifeContextsResponse, TodayResponse, UpcomingResponse } from "@stap/core/api-types";
import type { Locale } from "@stap/core/locales";
import { queryOptions, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef } from "react";

import { apiFetch } from "./api";

/** Every query key in one place, so invalidations cannot drift from reads. */
export const queryKeys = {
  today: () => ["today"] as const,
  upcoming: () => ["upcoming"] as const,
  lifeContexts: (locale: Locale) => ["life-contexts", locale] as const,
};

export const todayQuery = () =>
  queryOptions({
    queryKey: queryKeys.today(),
    queryFn: () => apiFetch<TodayResponse>("/api/v1/today"),
  });

/** The coming days' phrases, for the reminder texts (lib/reminder.ts). */
export const upcomingQuery = () =>
  queryOptions({
    queryKey: queryKeys.upcoming(),
    queryFn: () => apiFetch<UpcomingResponse>("/api/v1/challenge/upcoming"),
    staleTime: 10 * 60_000,
    // No screen observes it, so it would otherwise be collected.
    gcTime: Infinity,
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
export function useRefreshOnFocus({ refetch, isStale }: Pick<UseQueryResult, "refetch" | "isStale">) {
  const first = useRef(true);
  // Read through a ref: as a dependency, each new state of the query would run
  // the focus effect again, and a failing query would refetch without end.
  const stale = useRef(isStale);
  useEffect(() => {
    stale.current = isStale;
  }, [isStale]);
  useFocusEffect(
    useCallback(() => {
      if (first.current) {
        first.current = false;
        return;
      }
      if (stale.current) void refetch();
    }, [refetch]),
  );
}
