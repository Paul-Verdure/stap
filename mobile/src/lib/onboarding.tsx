import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Locale } from "@stap/core/locales";
import type { DutchLevel, Frequency, ReminderSlot } from "@stap/core/onboarding";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { supabase } from "./supabase";

/* ===========================================================================
   Onboarding answers, held above the router.
   ---------------------------------------------------------------------------
   The flow is collect-then-sign-up (ADR 0005): the answers exist before the
   account does, and the emailed code flips the session mid-flow, which makes
   the router re-evaluate its guards. Holding the draft here (and mirroring it
   to AsyncStorage) keeps it through that, through a locale switch and through
   the app being killed between the code and the final write.

   `finishing` tells the auth gate a sign-up is completing: keep the
   onboarding screen up even though a session now exists and /today still
   answers 409, until the answers are written.
=========================================================================== */

const STORAGE_KEY = "stap.onboarding";

export type OnboardingDraft = {
  /** Current screen, 0 (language) to LAST_STEP (recap + reminders). */
  step: number;
  locale: Locale | null;
  displayName: string;
  level: DutchLevel | null;
  /** Life-context slugs, 1 to MAX_CONTEXTS. */
  contexts: string[];
  frequency: Frequency | null;
  reminderTime: ReminderSlot | null;
  email: string;
};

export const LAST_STEP = 5;

export const initialDraft: OnboardingDraft = {
  step: 0,
  locale: null,
  displayName: "",
  level: null,
  contexts: [],
  frequency: null,
  reminderTime: null,
  email: "",
};

type OnboardingContext = {
  draft: OnboardingDraft;
  /** False until the stored draft has been read. */
  hydrated: boolean;
  patch: (patch: Partial<OnboardingDraft>) => void;
  /** Forget the draft: the profile now holds the answers. */
  reset: () => void;
  finishing: boolean;
  setFinishing: (finishing: boolean) => void;
};

const Context = createContext<OnboardingContext | null>(null);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<OnboardingDraft>(initialDraft);
  const [hydrated, setHydrated] = useState(false);
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) setDraft({ ...initialDraft, ...(JSON.parse(raw) as Partial<OnboardingDraft>) });
      })
      // A corrupt entry only costs the user their answers, never the app.
      .catch(() => undefined)
      .finally(() => setHydrated(true));
  }, []);

  const patch = useCallback((p: Partial<OnboardingDraft>) => {
    setDraft((current) => {
      const next = { ...current, ...p };
      void AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    setDraft(initialDraft);
    void AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
  }, []);

  // The draft holds a name and an email: it goes with the session.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") reset();
    });
    return () => data.subscription.unsubscribe();
  }, [reset]);

  const value = useMemo(
    () => ({ draft, hydrated, patch, reset, finishing, setFinishing }),
    [draft, hydrated, patch, reset, finishing],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useOnboarding(): OnboardingContext {
  const value = useContext(Context);
  if (!value) throw new Error("useOnboarding outside OnboardingProvider");
  return value;
}
