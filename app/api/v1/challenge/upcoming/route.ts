import { NextResponse } from "next/server";

import { ApiError, apiRoute } from "@/lib/api/http";
import { getUpcoming } from "@/lib/services/today";

// GET /api/v1/challenge/upcoming — the phrases of the coming days, for the
// text of the reminders the app schedules ahead (UpcomingResponse).
export const GET = apiRoute(async (_request, user) => {
  const upcoming = await getUpcoming(user.id);
  if (!upcoming) throw new ApiError("not_onboarded");
  return NextResponse.json(upcoming);
});
