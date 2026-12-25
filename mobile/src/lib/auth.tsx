import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { clearExports } from "./data-export";
import { clearReminders } from "./reminder-sync";
import { supabase } from "./supabase";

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
    // An export the last run could not clean up (Android, or a killed app).
    clearExports();
    void supabase.auth.getSession().then(({ data }) => {
      setState({ session: data.session, loading: false });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Nothing kept for one account may leak into the next, however the
      // session ended: sign-out, deletion or a token the server refused. (The
      // onboarding draft clears itself, see OnboardingProvider.)
      if (event === "SIGNED_OUT") {
        queryClient.clear();
        clearExports();
        void clearReminders().catch(() => undefined);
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

/**
 * Sign out of this phone. `local` drops the session before any request, so it
 * works offline and after the account is deleted, and leaves the user's web
 * session alone.
 */
export function signOut() {
  return supabase.auth.signOut({ scope: "local" });
}
