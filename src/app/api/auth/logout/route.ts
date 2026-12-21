import { NextRequest, NextResponse } from "next/server";

import { getServerEnv } from "@/config/env";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/constants/app";
import { clearAuthCookies, verifyCsrfToken } from "@/lib/auth-cookies";

export async function POST(request: NextRequest) {
  if (!verifyCsrfToken(request)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "CSRF_INVALID", message: "Invalid CSRF token." },
        request_id: request.headers.get("x-request-id") || "-",
      },
      { status: 403 }
    );
  }

  const { BACKEND_API_URL } = getServerEnv();
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (accessToken) {
    try {
      await fetch(`${BACKEND_API_URL}/api/v1/auth/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ refresh_token: refreshToken ?? null, all_sessions: false }),
      });
    } catch {
      // Best-effort backend revocation; always clear client cookies.
    }
  }

  const response = NextResponse.json({ success: true, message: "Logged out successfully." });
  clearAuthCookies(response);
  return response;
}
