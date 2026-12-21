import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from "@expo-google-fonts/inter";
import { Syne_600SemiBold, Syne_700Bold } from "@expo-google-fonts/syne";
import { QueryClientProvider } from "@tanstack/react-query";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { AuthProvider, useSession } from "@/lib/auth";
import { I18nProvider } from "@/lib/i18n";
import { queryClient } from "@/lib/query-client";
import { colors } from "@/ui";

// Keep the native splash up until fonts and the stored session are ready, so
// the first frame is already the right screen in the right typeface.
void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <I18nProvider>
          <StatusBar style="dark" />
          <AuthGate />
        </I18nProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

/** Signed-in users see the tabs, everyone else the (auth) group. */
function AuthGate() {
  const [fontsLoaded] = useFonts({
    Syne_600SemiBold,
    Syne_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
  });
  const { session, loading } = useSession();
  const ready = fontsLoaded && !loading;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    >
      <Stack.Protected guard={!!session}>
        <Stack.Screen name="(tabs)" />
      </Stack.Protected>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}
