import { NextRequest, NextResponse } from "next/server";

import { getServerEnv } from "@/config/env";
import { ACCESS_TOKEN_COOKIE } from "@/constants/app";
import { verifyCsrfToken } from "@/lib/auth-cookies";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  if (MUTATING_METHODS.has(request.method) && !verifyCsrfToken(request)) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "CSRF_INVALID", message: "Invalid or missing CSRF token." },
        request_id: request.headers.get("x-request-id") || "-",
      },
      { status: 403 }
    );
  }

  const { path } = await context.params;
  const { BACKEND_API_URL } = getServerEnv();
  const targetUrl = new URL(`${BACKEND_API_URL}/api/v1/${path.join("/")}`);
  targetUrl.search = request.nextUrl.search;

  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  headers.set("X-Request-ID", request.headers.get("x-request-id") || crypto.randomUUID());

  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const body =
    request.method !== "GET" && request.method !== "HEAD" ? await request.arrayBuffer() : undefined;

  try {
    const backendRes = await fetch(targetUrl, {
      method: request.method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
    });

    if (backendRes.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const responseText = await backendRes.text();
    const resHeaders = new Headers();
    const backendContentType = backendRes.headers.get("content-type");
    if (backendContentType) resHeaders.set("Content-Type", backendContentType);
    const reqId = backendRes.headers.get("x-request-id");
    if (reqId) resHeaders.set("X-Request-ID", reqId);

    return new NextResponse(responseText, {
      status: backendRes.status,
      headers: resHeaders,
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: { code: "BACKEND_UNAVAILABLE", message: "Unable to reach backend service." },
        request_id: request.headers.get("x-request-id") || "-",
      },
      { status: 503 }
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
