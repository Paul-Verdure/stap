import type { Session } from "@supabase/supabase-js";
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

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
    void supabase.auth.getSession().then(({ data }) => {
      setState({ session: data.session, loading: false });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      // Nothing cached for one account may leak into the next.
      if (event === "SIGNED_OUT") queryClient.clear();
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
