// Retention funnel — `pnpm stats`. READ-ONLY: one SELECT, nothing written.
//
// Each step counts users, so the funnel reads top to bottom:
//   signed up               a row in users (the auth trigger mirrors every
//                           identity, so this includes abandoned sign-ups)
//   onboarded               onboarded_at is set
//   reminder set            a reminder slot was chosen (reminder_time)
//   notifications enabled   at least one Web Push subscription, and the
//                           toggle not turned off (null means the default, on)
//   first challenge done    at least one challenge validated (state DONE)
//   returned D+1 / D+7      seen on exactly the 1st / 7th UTC day after
//                           sign-up. "Seen" is any trace a visit leaves: a
//                           challenge row (Home creates it on open), a daily
//                           activity or a game play. Only users who signed up
//                           at least that many days ago are counted, so a
//                           fresh cohort does not drag the rate down.
//
// Day boundaries are UTC, like the challenge day key (packages/core date.ts).
// dotenv/config: a standalone tsx script does not auto-load .env the way
// Next.js or prisma.config.ts does.
import "dotenv/config";

import { db } from "../lib/db";

type FunnelRow = {
  signed_up: bigint;
  onboarded: bigint;
  reminder_set: bigint;
  notifications_enabled: bigint;
  first_done: bigint;
  eligible_d1: bigint;
  returned_d1: bigint;
  eligible_d7: bigint;
  returned_d7: bigint;
};

async function main() {
  const [row] = await db.$queryRaw<FunnelRow[]>`
    WITH seen AS (
      SELECT user_id, date FROM challenges
      UNION SELECT user_id, date FROM daily_activities
      UNION SELECT user_id, date FROM game_plays
    ),
    u AS (
      SELECT
        id,
        onboarded_at,
        reminder_time,
        notifications_enabled,
        (created_at AT TIME ZONE 'UTC')::date AS signup_day
      FROM users
    )
    SELECT
      count(*) AS signed_up,
      count(*) FILTER (WHERE onboarded_at IS NOT NULL) AS onboarded,
      count(*) FILTER (WHERE reminder_time IS NOT NULL) AS reminder_set,
      count(*) FILTER (
        WHERE notifications_enabled IS DISTINCT FROM false
          AND EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = u.id)
      ) AS notifications_enabled,
      count(*) FILTER (
        WHERE EXISTS (
          SELECT 1 FROM challenges c WHERE c.user_id = u.id AND c.state = 'DONE'
        )
      ) AS first_done,
      count(*) FILTER (
        WHERE signup_day + 1 <= (now() AT TIME ZONE 'UTC')::date
      ) AS eligible_d1,
      count(*) FILTER (
        WHERE EXISTS (
          SELECT 1 FROM seen s WHERE s.user_id = u.id AND s.date = signup_day + 1
        )
      ) AS returned_d1,
      count(*) FILTER (
        WHERE signup_day + 7 <= (now() AT TIME ZONE 'UTC')::date
      ) AS eligible_d7,
      count(*) FILTER (
        WHERE EXISTS (
          SELECT 1 FROM seen s WHERE s.user_id = u.id AND s.date = signup_day + 7
        )
      ) AS returned_d7
    FROM u
  `;

  const n = (v: bigint) => Number(v);
  const signedUp = n(row.signed_up);
  const pct = (part: number, whole: number) =>
    whole === 0 ? "   –" : `${Math.round((part / whole) * 100)}%`.padStart(4);
  const line = (label: string, value: number, whole = signedUp, note = "") =>
    console.log(
      `  ${label.padEnd(24)}${String(value).padStart(5)}  ${pct(value, whole)}${note}`,
    );

  console.log("Retention funnel (all time, UTC days)\n");
  line("signed up", signedUp);
  line("onboarded", n(row.onboarded));
  line("reminder set", n(row.reminder_set));
  line("notifications enabled", n(row.notifications_enabled));
  line("first challenge done", n(row.first_done));
  line(
    "returned D+1",
    n(row.returned_d1),
    n(row.eligible_d1),
    `  of ${n(row.eligible_d1)} signed up 1+ day ago`,
  );
  line(
    "returned D+7",
    n(row.returned_d7),
    n(row.eligible_d7),
    `  of ${n(row.eligible_d7)} signed up 7+ days ago`,
  );
}

main()
  .catch((err) => {
    console.error("stats FAILED:\n", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
