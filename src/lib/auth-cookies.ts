import crypto from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

import { getServerEnv } from "@/config/env";
import {
  ACCESS_TOKEN_COOKIE,
  CSRF_HEADER_NAME,
  CSRF_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
} from "@/constants/app";

const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

export function setAuthCookies(
  response: NextResponse,
  tokens: { access_token: string; refresh_token: string; expires_in: number }
): void {
  const { AUTH_COOKIE_SECURE } = getServerEnv();
  const csrfToken = crypto.randomBytes(32).toString("hex");

  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.access_token, {
    httpOnly: true,
    secure: AUTH_COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    maxAge: tokens.expires_in,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refresh_token, {
    httpOnly: true,
    secure: AUTH_COOKIE_SECURE,
    sameSite: "lax",
    path: "/api",
    maxAge: SEVEN_DAYS_SECONDS,
  });

  response.cookies.set(CSRF_TOKEN_COOKIE, csrfToken, {
    httpOnly: false,
    secure: AUTH_COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    maxAge: SEVEN_DAYS_SECONDS,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  const { AUTH_COOKIE_SECURE } = getServerEnv();
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: AUTH_COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: AUTH_COOKIE_SECURE,
    sameSite: "lax",
    path: "/api",
    maxAge: 0,
  });
  response.cookies.set(CSRF_TOKEN_COOKIE, "", {
    httpOnly: false,
    secure: AUTH_COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export function verifyCsrfToken(request: NextRequest): boolean {
  const cookieToken = request.cookies.get(CSRF_TOKEN_COOKIE)?.value;
  const headerToken = request.headers.get(CSRF_HEADER_NAME);
  if (!cookieToken || !headerToken) return false;

  const cookieBuf = Buffer.from(cookieToken);
  const headerBuf = Buffer.from(headerToken);
  if (cookieBuf.length !== headerBuf.length) return false;
  return crypto.timingSafeEqual(cookieBuf, headerBuf);
}
