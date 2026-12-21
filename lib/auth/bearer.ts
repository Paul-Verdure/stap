import { createClient } from "@supabase/supabase-js";

// Bearer-token counterpart of getCurrentUser, for clients that cannot carry
// the session cookie (the native app). The token is the Supabase access token
// the app holds after verifyOtp; getClaims(jwt) verifies its signature (locally
// once the project signs with an asymmetric key), so the result is as
// trustworthy as the cookie path. Returns null on a missing or invalid token.
export async function getBearerUser(
  request: Request,
): Promise<{ id: string } | null> {
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data) return null;
  return { id: data.claims.sub };
}
