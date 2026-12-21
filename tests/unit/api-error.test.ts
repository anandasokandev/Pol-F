import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { normalizeApiError } from "@/lib/api-error";
import { sanitizeRedirectPath } from "@/lib/utils";

describe("normalizeApiError", () => {
  it("normalizes FastAPI validation errors by field", () => {
    const axiosErr = new AxiosError("Validation error", "422", undefined, undefined, {
      status: 422,
      statusText: "Unprocessable Entity",
      headers: {},
      config: { headers: new AxiosHeaders() },
      data: {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed.",
          details: [{ field: "body.email", message: "Invalid email", type: "value_error" }],
        },
        request_id: "req-123",
      },
    });

    const normalized = normalizeApiError(axiosErr);
    expect(normalized.status).toBe(422);
    expect(normalized.code).toBe("VALIDATION_ERROR");
    expect(normalized.requestId).toBe("req-123");
    expect(normalized.validationErrors).toEqual({ email: "Invalid email" });
  });

  it("handles network errors gracefully", () => {
    const axiosErr = new AxiosError("Network Error", "ERR_NETWORK");
    const normalized = normalizeApiError(axiosErr);
    expect(normalized.status).toBe(0);
    expect(normalized.code).toBe("NETWORK_ERROR");
  });
});

describe("sanitizeRedirectPath", () => {
  it("allows safe relative paths and blocks protocol-relative or external URLs", () => {
    expect(sanitizeRedirectPath("/superadmin/organisations")).toBe("/superadmin/organisations");
    expect(sanitizeRedirectPath("//evil.com")).toBe("/superadmin");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/superadmin");
    expect(sanitizeRedirectPath(null)).toBe("/superadmin");
  });
});
