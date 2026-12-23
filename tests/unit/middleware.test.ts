import { NextRequest } from "next/server";
import { afterEach, describe, expect, it } from "vitest";

import { ACCESS_TOKEN_COOKIE } from "@/constants/app";
import { middleware } from "@/middleware";

const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;

afterEach(() => {
  if (originalAppUrl === undefined) {
    delete process.env.NEXT_PUBLIC_APP_URL;
  } else {
    process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
  }
});

describe("middleware authentication redirects", () => {
  it("uses NEXT_PUBLIC_APP_URL for unauthenticated redirects behind a reverse proxy", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://puc.arumaliltechnologies.com";

    const request = new NextRequest("http://127.0.0.1:3200/desk/cases?status=open");
    const response = middleware(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://puc.arumaliltechnologies.com/login?redirect=%2Fdesk%2Fcases%3Fstatus%3Dopen"
    );
  });

  it("uses NEXT_PUBLIC_APP_URL for authenticated /login redirects", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://puc.arumaliltechnologies.com";

    const request = new NextRequest("http://localhost:3200/login", {
      headers: {
        cookie: `${ACCESS_TOKEN_COOKIE}=token-value`,
      },
    });
    const response = middleware(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("https://puc.arumaliltechnologies.com/desk");
  });

  it("falls back to x-forwarded-host and x-forwarded-proto when NEXT_PUBLIC_APP_URL is unset", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;

    const request = new NextRequest("http://127.0.0.1:3200/superadmin", {
      headers: {
        "x-forwarded-host": "puc.arumaliltechnologies.com",
        "x-forwarded-proto": "https",
      },
    });
    const response = middleware(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "https://puc.arumaliltechnologies.com/login?redirect=%2Fsuperadmin"
    );
  });

  it("falls back to request.url origin in local development", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;

    const request = new NextRequest("http://localhost:3000/desk");
    const response = middleware(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/login?redirect=%2Fdesk");
  });
});
