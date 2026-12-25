import type { AccountDeletedResponse } from "@stap/core/api-types";
import { NextResponse } from "next/server";

import { ApiError, apiRoute } from "@/lib/api/http";
import { deleteAccount } from "@/lib/services/account";

// DELETE /api/v1/account — irreversible hard delete of the signed-in user
// (ADR 0003). The token is the only way to name an account: there is no id to
// pass. The client asks for confirmation, then drops its own session.
export const DELETE = apiRoute(async (_request, user) => {
  if (!(await deleteAccount(user.id))) throw new ApiError("internal_error");
  return NextResponse.json({ deleted: true } satisfies AccountDeletedResponse);
});
