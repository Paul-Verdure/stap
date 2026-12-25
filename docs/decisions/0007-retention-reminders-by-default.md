# 0007 — Retention is a goal: reminders by default, a weekly target, real-life steps as the measure

- Status: Accepted
- Date: 2026-12-21
- Deciders: Project owner
- Supersedes: the "no streaks, no scores, opt-in reminders" product invariant
  (README, roadmap, Phase G design contract)
- Superseded by: —

## Context

Stap was built on a non-coercive stance: no streaks, no scores, a missed day
is "missed" and never "failed", and reminders are opt-in — chosen during
onboarding, but only switched on from the profile.

Production data four months after launch says that stance produced no return
loop at all:

- the six real sign-ups (2026-08-26 → 2026-09-07) each opened **exactly one**
  challenge, completed **none**, and never came back;
- five of the six picked a reminder time during onboarding, and **none** ever
  switched notifications on — the onboarding copy itself sent them to the
  profile to do it;
- zero push subscriptions exist; across all users, one challenge was created
  in the last 30 days.

The challenge happens *later, away from the app* ("say this to someone
today"). Without something that brings the user back at the right moment,
reading the phrase is the whole experience. Web Push, the only channel the PWA
had, also proved unreliable on iOS even once installed — which is why the app
is moving to a native client with local notifications (see the native
migration plan and the upcoming ADR 0008).

The differentiator is unchanged and now explicit: **Stap is for practising in a
real-life context** — saying a phrase to an actual person — not for drilling
on a screen. Retention matters because that practice only happens if the user
comes back.

## Decision

### 1. Reminders are on by default

The last onboarding screen asks for notification permission in context
("we'll remind you at 12:00 — that's what makes it stick"), and reminders are
on unless the user declines. They stay editable in the profile.

Per day, at most **two** notifications:

- **the reminder** at the user's chosen slot (`reminderTime`), on the days
  their frequency asks for (DAILY: every day; THREE_PER_WEEK: Mon / Wed / Fri,
  as `lib/reminders.ts` already rules);
- **an evening follow-up around 20:00 local time**, only if that day's
  challenge is neither done nor prepared. It is cancelled as soon as the user
  prepares or validates.

Both are **local** notifications scheduled by the native app — no server, no
cron — rescheduled for the next 7 days on every app open and after every
state change, so a done day never nags.

The notification text carries the day's own situation or phrase ("At the
pharmacy today? *Weet u waar de apotheek is?*"), not a generic "your phrase is
waiting".

### 2. A weekly target, not a streak

Regularity is shown as **progress towards a weekly target** derived from the
chosen frequency: "3 of 5 steps this week".

| Frequency | Weekly target |
| --- | --- |
| DAILY | 5 |
| THREE_PER_WEEK | 3 |
| OWN_PACE | 1 |

A step is a challenge validated (`ChallengeState.DONE`), whatever the feeling:
"I missed it" still counts, because the user went into the situation — the
existing copy ("You showed up. That's the step.") stays true. The week resets
on Monday; nothing accumulates that a single missed day can destroy. This
builds on the existing 7-day rhythm (`getWeekRhythm`, `MiniRhythm`) rather than
adding a counter table — the target is derived, like the rhythm.

There is still no score, no leaderboard, no XP, and "missed" still never
becomes "failed".

### 3. Coming back after an absence

If the user ignores the reminders for **3 days in a row** (no app open):

- the daily reminders stop — a notification nobody reads trains the user to
  switch them all off;
- at **D+3** one comeback notification offers an easy way back ("Pick it up
  again with an easy one: *Hallo, hoe gaat het?*"), and the next challenge is
  drawn from the lower level of the user's band;
- then **one per week**, for four weeks, then nothing until the next open.

Like the reminders, these are local notifications scheduled ahead at each
open, so they work without a server.

`OWN_PACE` users get no daily reminder by default, only the weekly nudge.

**Amended 2026-12-25:** the 3 days apply to `DAILY`. For `THREE_PER_WEEK` the
absence is **7 days** (comeback at D+7): with 3, every Friday-to-Monday gap
would count as one. `OWN_PACE`, only expected weekly, counts as away after 14
days, which only affects how easy the next challenge is. See `ABSENCE_DAYS` in
`packages/core/src/reminders.ts`.

### 4. What success is measured by

The primary indicator is **real-life steps per active user per week**
(validated challenges / users who opened the app that week). Secondary:
D+1 and D+7 retention, the share of users with reminders on, and the
onboarding → first-step conversion. `pnpm stats` reports this funnel from the
database; no third-party analytics SDK is added for now.

## Consequences

- **Copy changes.** "No streaks, no scores" (welcome subtitle) and "No
  reminders, no pressure" (`OWN_PACE`) no longer describe the product and are
  rewritten when the native onboarding is built. The "missed, never failed"
  wording stays.
- **Data.** No migration is required: the target is derived from
  `frequency` and the challenge history. `notificationsEnabled` keeps its
  meaning; the native app sets it from the OS permission.
- **The native plan.** Onboarding (S3) owns the permission ask and the
  default-on reminders; the core loop (S4) owns the 7-day rescheduling, the
  evening follow-up and the weekly target; the comeback rule ships with them.
- **The web.** Its Web Push reminders are not reworked to these rules: the web
  becomes a showcase + API after the native launch (ADR 0008), and its push
  pipeline is retired then.
- **Open for later.** Notification timing tied to the situation (morning for
  daycare, midday for shops) and personalised wording generated by an LLM are
  candidates for the AI workflows session, measured against the indicator
  above.
