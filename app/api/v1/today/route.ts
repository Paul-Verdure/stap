import { LOCALES } from "@stap/core/locales";
import { NextResponse } from "next/server";
import { z } from "zod";

import { ApiError, apiRoute, parseQuery } from "@/lib/api/http";
import { getToday } from "@/lib/services/today";

const Query = z.object({ locale: z.enum(LOCALES).optional() });

// GET /api/v1/today — the signed-in user and the day's challenge
// (TodayResponse in @stap/core/api-types). `?locale=` overrides the profile's
// UI locale for the localized phrase fields.
export const GET = apiRoute(async (request, user) => {
  const { locale } = parseQuery(request, Query);
  const today = await getToday(user.id, locale);
  if (!today) throw new ApiError("not_onboarded");
  return NextResponse.json(today);
});
