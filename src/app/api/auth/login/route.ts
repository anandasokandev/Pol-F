import { NextRequest, NextResponse } from "next/server";

import { getServerEnv } from "@/config/env";
import { setAuthCookies } from "@/lib/auth-cookies";

export async function POST(request: NextRequest) {
  const { BACKEND_API_URL } = getServerEnv();
  const body = await request.json();

  try {
    const backendRes = await fetch(`${BACKEND_API_URL}/api/v1/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Request-ID": request.headers.get("x-request-id") || crypto.randomUUID(),
      },
      body: JSON.stringify(body),
    });

    const data = await backendRes.json();
    if (!backendRes.ok) {
      return NextResponse.json(data, { status: backendRes.status });
    }

    const { tokens, user } = data.data;
    const response = NextResponse.json({
      success: true,
      message: data.message,
      data: { user },
    });
    setAuthCookies(response, tokens);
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
