"use server";

import { redirect } from "next/navigation";

import { getLocale } from "next-intl/server";

import { getCurrentUser } from "@/lib/auth/user";
import * as account from "@/lib/services/account";
import type { ExportResult } from "@/lib/services/account";
import { createClient } from "@/lib/supabase/server";

export type { AccountExport, ExportResult } from "@/lib/services/account";

/* ===========================================================================
   Account actions — thin wrappers over lib/services/account.
   ---------------------------------------------------------------------------
   exportMyData: the RGPD "export my data" path (G8, decision 3); the client
   turns the result into a downloadable file.

   deleteAccount: the irreversible hard delete (ADR 0003), then the web's own
   sign-out and redirect.
=========================================================================== */

// Only the failure path returns: a successful delete redirects instead.
export type DeleteResult = { status: "error" };

export async function deleteAccount(): Promise<DeleteResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };

  const locale = await getLocale();

  if (!(await account.deleteAccount(user.id))) return { status: "error" };

  // Clear the session cookies. `scope: "local"` skips the server-side logout
  // call, which would fail anyway now that the identity is gone — the point is
  // to drop the JWT, which stays signature-valid until it expires even though
  // it no longer resolves to a row.
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });

  // Outside any try/catch: redirect() signals by throwing.
  redirect(`/${locale}/login?deleted=1`);
}

export async function exportMyData(): Promise<ExportResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "error" };
  return account.exportMyData(user.id);
}
