import { NextRequest, NextResponse } from "next/server";

import { getServerEnv } from "@/config/env";
import { REFRESH_TOKEN_COOKIE } from "@/constants/app";
import { clearAuthCookies, setAuthCookies, verifyCsrfToken } from "@/lib/auth-cookies";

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

  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  if (!refreshToken) {
    const res = NextResponse.json(
      {
        success: false,
        error: { code: "NO_REFRESH_TOKEN", message: "Session expired." },
        request_id: request.headers.get("x-request-id") || "-",
      },
      { status: 401 }
    );
    clearAuthCookies(res);
    return res;
  }

  const { BACKEND_API_URL } = getServerEnv();
  try {
    const backendRes = await fetch(`${BACKEND_API_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Request-ID": request.headers.get("x-request-id") || crypto.randomUUID(),
      },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });

    const data = await backendRes.json();
    if (!backendRes.ok) {
      const errorRes = NextResponse.json(data, { status: backendRes.status });
      clearAuthCookies(errorRes);
      return errorRes;
    }

    const response = NextResponse.json({ success: true, message: "Tokens refreshed." });
    setAuthCookies(response, data.data);
    return response;
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "BACKEND_UNAVAILABLE", message: "Authentication service is unavailable." },
        request_id: request.headers.get("x-request-id") || "-",
      },
      { status: 503 }
    );
  }
}
