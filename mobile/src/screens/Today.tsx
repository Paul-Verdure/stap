import { setAudioModeAsync, useAudioPlayer } from "expo-audio";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { strings, type Strings } from "../i18n";
import { ApiError, fetchToday, type Today as TodayData } from "../lib/api";
import {
  cancelReminder,
  ensurePermission,
  getScheduledReminderTime,
  scheduleDailyReminder,
  scheduleTestReminder,
} from "../lib/reminder";
import { supabase } from "../lib/supabase";
import { colors, fonts, radius, structural } from "../theme";
import { Body, Card, Cta, Eyebrow, Nl } from "../ui";

// Fallback slot when the user never picked one during web onboarding.
const DEFAULT_SLOT = "18:00";

export function Today() {
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const apply = useCallback((p: Promise<TodayData>) => {
    return p.then(
      (next) => {
        setData(next);
        setError(null);
      },
      (e: unknown) =>
        setError(e instanceof ApiError && e.code === "not_onboarded" ? "not_onboarded" : "generic"),
    );
  }, []);

  // Retry / pull-to-refresh: clear the error first so the spinner shows.
  const load = useCallback(async () => {
    setError(null);
    await apply(fetchToday());
  }, [apply]);

  useEffect(() => {
    // Phrases must play even with the iPhone's silent switch on.
    void setAudioModeAsync({ playsInSilentMode: true });
    void apply(fetchToday());
  }, [apply]);

  const t = strings(data?.user.locale);

  if (!data && !error) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.foreground} />
      </View>
    );
  }

  if (error || !data) {
    return (
      <SafeAreaView style={[styles.screen, styles.center]}>
        <Body>{error === "not_onboarded" ? t.notOnboarded : t.genericError}</Body>
        <Cta label={t.retry} onPress={load} />
        <Cta label={t.signOut} variant="ghost" onPress={() => supabase.auth.signOut()} />
      </SafeAreaView>
    );
  }

  const { challenge, user } = data;
  const phrase = challenge?.phrase;

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <View style={styles.header}>
          <Text style={styles.brand}>Stap</Text>
          <Pressable accessibilityRole="button" onPress={() => supabase.auth.signOut()} hitSlop={12}>
            <Text style={styles.link}>{t.signOut}</Text>
          </Pressable>
        </View>

        <Text style={styles.greeting}>{t.greeting(user.name ?? "")}</Text>

        {phrase && (
          <>
            <View style={styles.hero}>
              <View style={styles.heroTop}>
                <Text style={styles.heroEyebrow}>{t.todayEyebrow}</Text>
                {challenge.state === "DONE" && <Text style={styles.pill}>{t.done}</Text>}
              </View>
              <Nl size={34} color={colors.background}>{phrase.nl}</Nl>
              <Text style={styles.phonetic}>{phrase.phonetic}</Text>
              <Text style={styles.meaning}>{phrase.meaning}</Text>
              {phrase.context && <Text style={styles.heroMeta}>{t.where(phrase.context)}</Text>}
              {phrase.audioUrl && <ListenButton url={phrase.audioUrl} label={t.listen} />}
            </View>

            <ReminderCard slot={user.reminderTime ?? DEFAULT_SLOT} t={t} />

            <Card>
              <Eyebrow>{t.situation}</Eyebrow>
              <Body>{phrase.situation}</Body>
            </Card>

            {phrase.tips.length > 0 && (
              <Card>
                <Eyebrow>{t.tips}</Eyebrow>
                {phrase.tips.map((tip) => (
                  <Body key={tip}>• {tip}</Body>
                ))}
              </Card>
            )}

            {phrase.reply && (
              <Card>
                <Eyebrow>{t.reply}</Eyebrow>
                <Nl size={22}>{phrase.reply.nl}</Nl>
                <Body muted>{phrase.reply.meaning}</Body>
                {phrase.reply.audioUrl && (
                  <ListenButton url={phrase.reply.audioUrl} label={t.listen} variant="ink" />
                )}
              </Card>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function ListenButton({
  url,
  label,
  variant = "accent",
}: {
  url: string;
  label: string;
  variant?: "accent" | "ink";
}) {
  const player = useAudioPlayer(url);
  return (
    <Cta
      label={`▶  ${label}`}
      variant={variant}
      onPress={() => {
        void player.seekTo(0);
        player.play();
      }}
    />
  );
}

/**
 * The reminder, armed in one tap from the home screen — the gap the PWA could
 * not close (5 of 6 users picked a slot, none ever switched push on).
 */
function ReminderCard({ slot, t }: { slot: string; t: Strings }) {
  const [scheduled, setScheduled] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getScheduledReminderTime().then(setScheduled);
  }, []);

  const content = { title: t.notifTitle, body: t.notifBody };

  async function enable() {
    setBusy(true);
    const ok = await ensurePermission();
    setDenied(!ok);
    if (ok) {
      await scheduleDailyReminder(slot, content);
      setScheduled(slot);
    }
    setBusy(false);
  }

  async function disable() {
    await cancelReminder();
    setScheduled(null);
  }

  async function test() {
    if (await ensurePermission()) await scheduleTestReminder(10, content);
    else setDenied(true);
  }

  return (
    <Card style={scheduled ? undefined : styles.reminderOff}>
      <Eyebrow>{t.reminderTitle}</Eyebrow>
      <Body>{scheduled ? t.reminderOn(scheduled) : t.reminderOff}</Body>
      {denied && <Text style={styles.error}>{t.reminderDenied}</Text>}
      {scheduled ? (
        <View style={styles.row}>
          <View style={styles.flex}>
            <Cta label={t.reminderTest} variant="ink" onPress={test} />
          </View>
          <View>
            <Cta label={t.reminderDisable} variant="ghost" onPress={disable} />
          </View>
        </View>
      ) : (
        <Cta label={t.reminderEnable(slot)} onPress={enable} loading={busy} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 16, padding: 24, backgroundColor: colors.background },
  content: { padding: 20, gap: 16, paddingBottom: 48 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brand: { fontFamily: fonts.display, fontSize: 22, color: colors.foreground },
  link: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.muted },
  greeting: { fontFamily: fonts.display, fontSize: 30, color: colors.foreground },
  // The invariant ink hero, as on the web Home.
  hero: {
    ...structural,
    backgroundColor: colors.foreground,
    borderRadius: radius.xl,
    padding: 24,
    gap: 10,
  },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroEyebrow: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: colors.accent,
  },
  pill: {
    fontFamily: fonts.bodySemi,
    fontSize: 12,
    color: colors.foreground,
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: "hidden",
  },
  phonetic: { fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.accent },
  meaning: { fontFamily: fonts.body, fontSize: 17, color: colors.background },
  heroMeta: { fontFamily: fonts.body, fontSize: 14, color: colors.border },
  reminderOff: { borderColor: colors.accent, borderWidth: 2 },
  row: { flexDirection: "row", gap: 8 },
  flex: { flex: 1 },
  error: { fontFamily: fonts.bodyMedium, color: colors.destructive },
});
