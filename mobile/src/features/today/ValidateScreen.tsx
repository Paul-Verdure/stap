import type { Feeling } from "@stap/core/api-types";
import { MAX_STORY_LENGTH } from "@stap/core/challenge-config";
import { Redirect } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useTranslations } from "use-intl";

import { useToday } from "@/lib/queries";
import { Cta, ErrorText, Eyebrow, Screen, TextField, Title } from "@/ui";

import { ChallengeHero, HeroSurface, Pill } from "./ChallengeHero";
import { FocusScreen, goHome } from "./FocusScreen";
import { useChallengeError, useNoChance, useValidate } from "./mutations";
import { FeelingSelect, HeardWordsField, withDraft } from "./validate-fields";
import { WeekProgress } from "./WeekProgress";

const SAVED_MESSAGE = {
  AT_EASE: "savedAtEase",
  HESITANT: "savedHesitant",
  MISSED: "savedMissed",
} as const satisfies Record<Feeling, string>;

/** "Tell me": how it went, an optional story, the words heard. */
export function ValidateScreen() {
  const t = useTranslations();
  const { data } = useToday();
  // The challenge being told, held for the life of the screen: if the day
  // rolls over meanwhile, the server refuses it instead of filing this story
  // under a phrase the user has not seen.
  const [challenge] = useState(data?.challenge);
  const [feeling, setFeeling] = useState<Feeling | null>(null);
  const [story, setStory] = useState("");
  const [words, setWords] = useState<string[]>([]);
  const [draft, setDraft] = useState("");

  const validate = useValidate();
  const noChance = useNoChance();
  const busy = validate.isPending || noChance.isPending;
  const error = useChallengeError(validate.error ?? noChance.error, t("Validate.saveError"));

  if (!challenge) return <Redirect href="/" />;

  if (validate.isSuccess && feeling) {
    return (
      <Screen scroll={false}>
        <Pill>{t("Validate.savedChip")}</Pill>
        <View accessibilityLiveRegion="polite">
          <Title>{t(`Validate.${SAVED_MESSAGE[feeling]}`)}</Title>
        </View>
        <HeroSurface>
          <WeekProgress week={validate.data.week} onHero />
        </HeroSurface>
        <Cta label={t("Validate.backHome")} onPress={goHome} />
      </Screen>
    );
  }

  const save = () => {
    if (!feeling) return;
    noChance.reset();
    validate.mutate({
      challengeId: challenge.id,
      feeling,
      story,
      heardWords: withDraft(words, draft),
    });
  };

  return (
    <FocusScreen
      title={t("Validate.title")}
      footer={
        <>
          {error && <ErrorText>{error}</ErrorText>}
          <Cta
            label={t("Validate.save")}
            disabled={!feeling || noChance.isPending}
            loading={validate.isPending}
            onPress={save}
          />
        </>
      }
    >
      <ChallengeHero phrase={challenge.phrase} eyebrow={t("Prepare.recapEyebrow")} detailed={false} />

      <View style={styles.section}>
        <Title level={2}>{t("Validate.howWasIt")}</Title>
        <FeelingSelect value={feeling} onChange={setFeeling} />
        {challenge.state !== "SKIPPED" && (
          <Cta
            label={t("Validate.noChance")}
            variant="ghost"
            disabled={busy}
            loading={noChance.isPending}
            onPress={() => {
              validate.reset();
              noChance.mutate({ challengeId: challenge.id }, { onSuccess: goHome });
            }}
          />
        )}
      </View>

      <View style={styles.section}>
        <Eyebrow>{t("Validate.storyTitle")}</Eyebrow>
        <TextField
          label={t("Validate.storyTitle")}
          placeholder={t("Validate.storyPlaceholder")}
          multiline
          maxLength={MAX_STORY_LENGTH}
          value={story}
          onChangeText={setStory}
        />
      </View>

      <View style={styles.section}>
        <Eyebrow>{t("Validate.wordsTitle")}</Eyebrow>
        <HeardWordsField
          words={words}
          draft={draft}
          onChangeWords={setWords}
          onChangeDraft={setDraft}
        />
      </View>
    </FocusScreen>
  );
}

const styles = StyleSheet.create({ section: { gap: 12 } });
