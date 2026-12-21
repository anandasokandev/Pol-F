import { NextRequest, NextResponse } from "next/server";

import { getServerEnv } from "@/config/env";
import { ACCESS_TOKEN_COOKIE } from "@/constants/app";

export async function GET(request: NextRequest) {
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "UNAUTHORIZED", message: "Not authenticated." },
        request_id: request.headers.get("x-request-id") || "-",
      },
      { status: 401 }
    );
  }

  const { BACKEND_API_URL } = getServerEnv();
  try {
    const backendRes = await fetch(`${BACKEND_API_URL}/api/v1/auth/me`, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "X-Request-ID": request.headers.get("x-request-id") || crypto.randomUUID(),
      },
    });

    const data = await backendRes.json();
    return NextResponse.json(data, { status: backendRes.status });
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
