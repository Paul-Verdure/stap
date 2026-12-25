import { NextResponse } from "next/server";

import { ApiError, apiRoute } from "@/lib/api/http";
import { exportMyData } from "@/lib/services/account";

// GET /api/v1/account/export — the signed-in user's data as JSON
// (AccountExport in @stap/core/api-types), never cached along the way.
export const GET = apiRoute(async (_request, user) => {
  const result = await exportMyData(user.id);
  if (result.status !== "done") throw new ApiError("internal_error");
  return NextResponse.json(result.data, { headers: { "Cache-Control": "no-store" } });
});
