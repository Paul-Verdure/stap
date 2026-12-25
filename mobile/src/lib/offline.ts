import AsyncStorage from "@react-native-async-storage/async-storage";
import type { TodayResponse, UpcomingResponse } from "@stap/core/api-types";
import type { QueryClient } from "@tanstack/react-query";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import { queryKeys } from "./queries";

/* ===========================================================================
   What stays available without a network: today's challenge and its audio.
   ---------------------------------------------------------------------------
   The /today and upcoming answers are mirrored to AsyncStorage and put back in
   the query cache on a cold start, with their original age, so they are shown
   at once and refetched right after. Writing (prepare, validate) does need the
   network: there is no queue, the screens say so and keep what was typed.
=========================================================================== */

const STORAGE_KEY = "stap.daily";

type StoredDaily = {
  userId: string;
  today: TodayResponse;
  todayAt: number;
  upcoming: UpcomingResponse | null;
};

/** Mirror the cached daily data of `userId` to disk. */
export async function saveDaily(queryClient: QueryClient, userId: string): Promise<void> {
  const state = queryClient.getQueryState<TodayResponse>(queryKeys.today());
  if (!state?.data) return;
  const stored: StoredDaily = {
    userId,
    today: state.data,
    todayAt: state.dataUpdatedAt,
    upcoming: queryClient.getQueryData<UpcomingResponse>(queryKeys.upcoming()) ?? null,
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(stored)).catch(() => undefined);
}

/** Put the mirrored data back, if it belongs to `userId`. */
export async function restoreDaily(queryClient: QueryClient, userId: string): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const stored = raw ? (JSON.parse(raw) as StoredDaily) : null;
    if (stored?.userId !== userId) return;
    queryClient.setQueryData(queryKeys.today(), stored.today, { updatedAt: stored.todayAt });
    if (stored.upcoming) {
      queryClient.setQueryData(queryKeys.upcoming(), stored.upcoming, { updatedAt: stored.todayAt });
    }
  } catch {
    // An unreadable mirror only costs the offline view.
  }
}

/** Forget everything: nothing of one account may show up in the next. */
export async function clearDaily(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY).catch(() => undefined);
  await cacheAudio([]);
}

// --- Audio clips --------------------------------------------------------------

const audioDirectory = () => new Directory(Paths.cache, "phrase-audio");

/** The clip's place on disk: "phrase-audio_hallo.mp3", "replies_hallo.mp3". */
function audioFile(url: string): File {
  const name = url.split("?")[0].split("/").slice(-2).join("_").replace(/[^\w.-]/g, "_");
  return new File(audioDirectory(), name);
}

let caching: Promise<void> = Promise.resolve();

/** Keep exactly these clips on disk: download the missing, drop the others. */
export function cacheAudio(urls: string[]): Promise<void> {
  if (Platform.OS === "web") return Promise.resolve();
  // One run at a time: two would download the same file over each other.
  caching = caching.then(async () => {
    try {
      const directory = audioDirectory();
      directory.create({ idempotent: true, intermediates: true });
      const wanted = urls.map(audioFile);
      for (const entry of directory.list()) {
        if (!wanted.some((file) => file.name === entry.name)) entry.delete();
      }
      for (const [i, file] of wanted.entries()) {
        if (file.exists) continue;
        await File.downloadFileAsync(urls[i], file).catch(() => {
          // Android may leave a partial file behind; the next open retries.
          if (file.exists) file.delete();
        });
      }
    } catch (error) {
      console.warn("audio cache:", error);
    }
  });
  return caching;
}

/** The local copy of a clip when there is one, else its URL. */
export function audioSource(url: string): string {
  if (Platform.OS === "web") return url;
  const file = audioFile(url);
  return file.exists ? file.uri : url;
}
