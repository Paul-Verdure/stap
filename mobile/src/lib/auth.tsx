import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { clearDaily, restoreDaily } from "./offline";
import { cancelReminders } from "./reminder";
import { readStoredSession, supabase } from "./supabase";

type AuthState = {
  session: Session | null;
  /** True until the stored session has been read from AsyncStorage. */
  loading: boolean;
};

const AuthContext = createContext<AuthState>({ session: null, loading: true });

/** Mirrors the Supabase session into React; the router's auth gate reads it. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AuthState>({ session: null, loading: true });

  useEffect(() => {
    // From disk first, so the app opens without a network (see
    // readStoredSession). A refresh the server refuses comes as SIGNED_OUT.
    void readStoredSession().then(async (session) => {
      if (session) await restoreDaily(queryClient, session.user.id);
      setState((current) => (current.loading ? { session, loading: false } : current));
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "INITIAL_SESSION") return;
      // Nothing cached or scheduled for one account may leak into the next.
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        void clearDaily();
        void cancelReminders();
      }
      setState({ session, loading: false });
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useSession(): AuthState {
  return useContext(AuthContext);
}

export function signOut() {
  return supabase.auth.signOut();
}
