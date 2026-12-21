import { focusManager, QueryCache, QueryClient } from "@tanstack/react-query";
import { AppState, Platform } from "react-native";

import { isApiError } from "./api";
import { supabase } from "./supabase";

// React Native has no window focus event: tell TanStack Query the app is
// "focused" whenever it comes back to the foreground, so stale queries
// refetch on return (e.g. the day rolled over while Stap was in background).
focusManager.setEventListener((setFocused) => {
  if (Platform.OS === "web") return undefined;
  const sub = AppState.addEventListener("change", (state) => setFocused(state === "active"));
  return () => sub.remove();
});

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    // A 401 means the session is gone server-side (revoked, expired refresh):
    // drop it locally, which sends the auth gate back to sign-in.
    onError: (error) => {
      if (isApiError(error, "unauthorized")) void supabase.auth.signOut();
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Retry only what may succeed on a second try: no answer, or a 5xx.
      retry: (failures, error) =>
        failures < 2 && (!isApiError(error) || error.status === 0 || error.status >= 500),
    },
  },
});
