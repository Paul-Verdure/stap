import { useAudioPlayer } from "expo-audio";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { audioSource } from "@/lib/offline";
import { Cta } from "@/ui";

/** Plays a phrase, from the copy on disk whenever there is one. */
export function ListenButton({ url, variant = "accent" }: { url: string; variant?: "accent" | "ink" }) {
  const t = useTranslations("Native");
  const [source, setSource] = useState(() => audioSource(url));
  const player = useAudioPlayer(source);

  return (
    <Cta
      label={`▶  ${t("listen")}`}
      variant={variant}
      onPress={() => {
        // The clip may have reached the disk since this button appeared.
        const latest = audioSource(url);
        if (latest !== source) {
          player.replace(latest);
          setSource(latest);
        } else {
          void player.seekTo(0);
        }
        player.play();
      }}
    />
  );
}
