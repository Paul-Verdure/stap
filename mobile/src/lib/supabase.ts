import "react-native-url-polyfill/auto";

import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient, type Session } from "@supabase/supabase-js";
import { AppState } from "react-native";

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;

// The library's own default key, spelled out so readStoredSession can use it.
const SESSION_KEY = `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-auth-token`;

/**
 * The session as last written to disk, even if its access token has expired.
 * `getSession()` refreshes an expired token first, so offline it spends half a
 * minute retrying and then reports no session at all, for a user who is still
 * signed in. Null only when there is really nobody.
 */
export async function readStoredSession(): Promise<Session | null> {
  try {
    const session = JSON.parse((await AsyncStorage.getItem(SESSION_KEY)) ?? "null") as Session | null;
    return session?.refresh_token && session.user ? session : null;
  } catch {
    return null;
  }
}

// Same Supabase project as the web app: one account, two clients. The session
// lives in AsyncStorage, so the user signs in once per install.
export const supabase = createClient(
  SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      storage: AsyncStorage,
      storageKey: SESSION_KEY,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

// Refresh tokens only while the app is in the foreground (registered once).
AppState.addEventListener("change", (state) => {
  if (state === "active") supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
