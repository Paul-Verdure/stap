import { Stack } from "expo-router";

import { colors } from "@/ui";

// Signed-out screens. Only sign-in for now; native onboarding joins it later.
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
