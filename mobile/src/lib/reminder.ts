import type { TodayResponse, UpcomingResponse } from "@stap/core/api-types";
import { planReminders, type PlannedReminder } from "@stap/core/reminders";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { createTranslator } from "use-intl/core";

import { MESSAGES } from "./messages";
import { queryKeys, todayQuery, upcomingQuery } from "./queries";
import { queryClient } from "./query-client";

/* ===========================================================================
   Reminders: LOCAL notifications the OS fires on its own (ADR 0007).
   ---------------------------------------------------------------------------
   Which ones, and when, is decided by the pure `planReminders` in
   @stap/core/reminders. This file gives it the current settings, writes the
   text and hands dated triggers to the OS. Every sync starts by cancelling
   everything, which also clears the repeating triggers of earlier builds.
=========================================================================== */

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function ensurePermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return asked.granted;
}

/** The OS permission as it stands, without asking. */
export async function hasPermission(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

type Translate = ReturnType<typeof translator>;

function translator(locale: TodayResponse["user"]["locale"]) {
  return createTranslator({ locale, messages: MESSAGES[locale], namespace: "Native.notifications" });
}

function contentOf({ kind, phrase }: PlannedReminder, t: Translate) {
  const title = t(`${kind}.title`);
  if (!phrase) return { title, body: t("noPhrase") };
  const body = t(`${kind}.body`, { nl: phrase.nl });
  return {
    title,
    body: phrase.context ? `${body}\n${t("where", { context: phrase.context })}` : body,
  };
}

/** Replace whatever is scheduled with the plan for the cached settings. */
async function arm(): Promise<void> {
  const today = queryClient.getQueryData<TodayResponse>(queryKeys.today());
  if (!today) return;
  const { user, challenge } = today;
  const upcoming = queryClient.getQueryData<UpcomingResponse>(queryKeys.upcoming());
  const plan = planReminders({
    now: new Date(),
    settings: {
      enabled: user.notificationsEnabled,
      frequency: user.frequency,
      reminderTime: user.reminderTime,
    },
    today: challenge && {
      date: challenge.date,
      state: challenge.state,
      phrase: { nl: challenge.phrase.nl, context: challenge.phrase.context },
    },
    upcoming: Object.fromEntries(
      (upcoming?.days ?? []).map(({ date, nl, context }) => [date, { nl, context }]),
    ),
  });

  const t = translator(user.locale);
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const reminder of plan) {
    await Notifications.scheduleNotificationAsync({
      content: contentOf(reminder, t),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: reminder.at },
    });
  }
}

// Syncs run one after the other: two interleaved ones would schedule twice.
let queue: Promise<void> = Promise.resolve();

function enqueue(job: () => Promise<void>): Promise<void> {
  if (Platform.OS === "web") return Promise.resolve();
  queue = queue.then(job).catch((error: unknown) => console.warn("reminders:", error));
  return queue;
}

/**
 * Re-arm every reminder from the current settings: the one entry point, called
 * on app open and after each change of the day's challenge. After writing
 * settings elsewhere (the profile), pass `refresh` so they are read back from
 * the server first. Never rejects.
 */
export function syncReminders({ refresh = false }: { refresh?: boolean } = {}): Promise<void> {
  return enqueue(async () => {
    if (refresh) await queryClient.fetchQuery({ ...todayQuery(), staleTime: 0 });
    if (!(await hasPermission())) return;
    // Arm from what is known before any request: the app is often left right
    // after "I'll go for it", and tonight's follow-up must already be gone.
    await arm();
    const before = queryClient.getQueryData(queryKeys.upcoming());
    const after = await queryClient
      .fetchQuery({ ...upcomingQuery(), ...(refresh ? { staleTime: 0 } : null) })
      .catch(() => before);
    if (after !== before) await arm();
  });
}

/**
 * Sign-out: drop every reminder, scheduled or already shown. Queued behind any
 * running sync, which therefore cannot re-arm after it; later ones find no
 * cached /today and schedule nothing.
 */
export function cancelReminders(): Promise<void> {
  return enqueue(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  });
}
