import type { LifeContextsResponse } from "@stap/core/api-types";
import { LOCALES } from "@stap/core/locales";
import { localize } from "@stap/core/localize";
import { NextResponse } from "next/server";
import { z } from "zod";

import { parseQuery, publicRoute } from "@/lib/api/http";
import { db } from "@/lib/db";

const Query = z.object({ locale: z.enum(LOCALES).optional() });

// GET /api/v1/life-contexts — the seeded catalog the onboarding offers,
// localized. Public on purpose: the native flow collects its answers before
// the account exists (collect-then-sign-up, ADR 0005), and the list is the
// same for everyone.
export const GET = publicRoute(async (request) => {
  const { locale } = parseQuery(request, Query);
  const rows = await db.lifeContext.findMany({
    orderBy: { slug: "asc" },
    select: { slug: true, nameEn: true, nameFr: true },
  });
  const body: LifeContextsResponse = {
    contexts: rows.map((r) => ({ slug: r.slug, name: localize(r, "name", locale ?? LOCALES[0]) })),
  };
  return NextResponse.json(body);
});
