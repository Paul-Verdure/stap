import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { AppState } from "react-native";

import { useSession } from "./auth";
import { cacheAudio, saveDaily } from "./offline";
import { todayQuery } from "./queries";
import { syncReminders } from "./reminder";

/**
 * Everything that follows from today's challenge outside the screens: the
 * offline copy, the audio clips and the reminders. Runs on each new /today
 * answer (a fetch, or a mutation writing the cache) and each return to the app.
 */
export function useDailySync(active: boolean): void {
  const queryClient = useQueryClient();
  const userId = useSession().session?.user.id;
  // Shares the Today screen's cache entry: no extra request.
  const { data } = useQuery({ ...todayQuery(), enabled: active });

  useEffect(() => {
    if (!active || !data || !userId) return;
    const phrase = data.challenge?.phrase;
    const clips = [phrase?.audioUrl, phrase?.reply?.audioUrl];
    void saveDaily(queryClient, userId);
    void cacheAudio(clips.filter((url) => typeof url === "string"));
    // Saved again afterwards, now with the upcoming phrases the sync fetched.
    void syncReminders().then(() => saveDaily(queryClient, userId));
  }, [active, data, userId, queryClient]);

  useEffect(() => {
    if (!active) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncReminders();
    });
    return () => sub.remove();
  }, [active]);
}
