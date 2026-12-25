import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { Syne_600SemiBold, Syne_700Bold } from "@expo-google-fonts/syne";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";

import { isApiError } from "@/lib/api";
import { AuthProvider, useSession } from "@/lib/auth";
import { useDailySync } from "@/lib/daily-sync";
import { I18nProvider } from "@/lib/i18n";
import { OnboardingProvider, useOnboarding } from "@/lib/onboarding";
import { todayQuery } from "@/lib/queries";
import { queryClient } from "@/lib/query-client";
import { colors } from "@/ui";

// Keep the native splash up until fonts and the stored session are ready, so
// the first frame is already the right screen in the right typeface.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OnboardingProvider>
          <I18nProvider>
            <StatusBar style="dark" />
            <AuthGate />
          </I18nProvider>
        </OnboardingProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

/**
 * Which part of the app a user may see:
 * - signed out: sign-in, and onboarding (which creates the account);
 * - signed in without a profile (/today answers 409): onboarding only;
 * - signed in with a profile: the tabs.
 * While a sign-up completes (`finishing`), onboarding stays up although a
 * session already exists, until its answers are written.
 */
function AuthGate() {
  const [fontsLoaded] = useFonts({
    Syne_600SemiBold,
    Syne_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const { session, loading } = useSession();
  const { finishing, hydrated } = useOnboarding();
  // Shares the Today screen's cache entry: no extra request.
  const today = useQuery({ ...todayQuery(), enabled: !!session });
  // The last settled answer. An errored query goes back to "pending" on each
  // refetch: gating on that would unmount the whole tree, whose remount
  // refetches again, forever (a blank app whenever the API is unreachable).
  const [answer, setAnswer] = useState<"app" | "onboarding" | null>(null);
  const latest = !session
    ? null
    : today.isPending
      ? answer
      : isApiError(today.error, "not_onboarded")
        ? "onboarding"
        : "app";
  if (latest !== answer) setAnswer(latest);
  const needsOnboarding = latest === "onboarding";
  useDailySync(!!session && !needsOnboarding && !finishing);
  // On a cold start with a stored session, wait for /today's answer so the
  // first screen is the right one (tabs or onboarding).
  const checking = !!session && !finishing && latest === null;
  const ready = fontsLoaded && !loading && hydrated && !checking;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Protected guard={!!session && !needsOnboarding && !finishing}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="prepare" />
        <Stack.Screen name="validate" />
      </Stack.Protected>
      <Stack.Protected guard={!session && !finishing}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
      <Stack.Protected guard={!session || needsOnboarding || finishing}>
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
    </Stack>
  );
}
