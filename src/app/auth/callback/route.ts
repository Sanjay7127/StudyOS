import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * Validate redirect URL to prevent open redirect attacks
 * Only allows relative paths starting with / (not //)
 */
function getSafeRedirect(redirectParam: string | null): string {
  const defaultRedirect = "/dashboard";
  if (!redirectParam) return defaultRedirect;

  // Must start with single slash and not be a protocol-relative URL
  const isRelative = redirectParam.startsWith("/") && !redirectParam.startsWith("//");
  // Block any URLs with protocol handlers
  const hasProtocol = redirectParam.includes(":");

  return isRelative && !hasProtocol ? redirectParam : defaultRedirect;
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const redirect = getSafeRedirect(requestUrl.searchParams.get("redirect"));
  const origin = requestUrl.origin;

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (error) {
      console.error("Auth callback error:", error);
      return NextResponse.redirect(`${origin}/login?error=auth_error`);
    }
  }

  return NextResponse.redirect(`${origin}${redirect}`);
}
