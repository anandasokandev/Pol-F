import axios from "axios";

import { CSRF_HEADER_NAME, CSRF_TOKEN_COOKIE } from "@/constants/app";
import type { AuthUser, LoginPayload } from "@/features/auth/types/auth.types";
import { apiClient } from "@/lib/api-client";
import { normalizeApiError } from "@/lib/api-error";
import type { SuccessResponse } from "@/types/api";

function getCsrfHeader(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const match = document.cookie.split("; ").find((row) => row.startsWith(`${CSRF_TOKEN_COOKIE}=`));
  const token = match ? decodeURIComponent(match.split("=").slice(1).join("=")) : undefined;
  return token ? { [CSRF_HEADER_NAME]: token } : {};
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthUser> {
    try {
      const response = await axios.post<SuccessResponse<{ user: AuthUser }>>(
        "/api/auth/login",
        payload,
        { withCredentials: true }
      );
      return response.data.data.user;
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  async logout(): Promise<void> {
    try {
      await axios.post(
        "/api/auth/logout",
        {},
        {
          withCredentials: true,
          headers: getCsrfHeader(),
        }
      );
    } catch (error) {
      throw normalizeApiError(error);
    }
  },

  async getSession(): Promise<AuthUser> {
    try {
      const response = await axios.get<SuccessResponse<AuthUser>>("/api/auth/session", {
        withCredentials: true,
      });
      return response.data.data;
    } catch (error) {
      const normalized = normalizeApiError(error);
      if (normalized.status === 401) {
        const meRes = await apiClient.get<SuccessResponse<AuthUser>>("/auth/me");
        return meRes.data.data;
      }
      throw normalized;
    }
  },
};
