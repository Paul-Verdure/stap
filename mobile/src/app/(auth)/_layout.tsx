import { Stack } from "expo-router";

import { colors } from "@/ui";

// Signed-out screens. Onboarding sits beside this group in the root stack:
// it is also reached signed in, when the account has no profile yet.
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
