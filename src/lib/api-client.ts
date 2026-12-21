import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";

import { publicEnv } from "@/config/env";
import { CSRF_HEADER_NAME, CSRF_TOKEN_COOKIE } from "@/constants/app";
import { normalizeApiError } from "@/lib/api-error";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

function getCookieValue(name: string): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie.split("; ").find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=").slice(1).join("=")) : undefined;
}

const MUTATING_METHODS = new Set(["post", "put", "patch", "delete"]);

export const apiClient = axios.create({
  baseURL: "/api/v1",
  timeout: publicEnv.NEXT_PUBLIC_API_TIMEOUT_MS,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    config.headers.set("X-Request-ID", crypto.randomUUID());
  }
  const method = config.method?.toLowerCase();
  if (method && MUTATING_METHODS.has(method)) {
    const csrfToken = getCookieValue(CSRF_TOKEN_COOKIE);
    if (csrfToken) {
      config.headers.set(CSRF_HEADER_NAME, csrfToken);
    }
  }
  return config;
});

let refreshPromise: Promise<void> | null = null;

async function refreshSessionSingleFlight(): Promise<void> {
  if (!refreshPromise) {
    const csrfToken = getCookieValue(CSRF_TOKEN_COOKIE);
    refreshPromise = axios
      .post(
        "/api/auth/refresh",
        {},
        {
          withCredentials: true,
          headers: csrfToken ? { [CSRF_HEADER_NAME]: csrfToken } : {},
        }
      )
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !originalRequest.url?.includes("/auth/login")
    ) {
      originalRequest._retry = true;
      try {
        await refreshSessionSingleFlight();
        return apiClient(originalRequest);
      } catch (refreshError) {
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          const currentPath = encodeURIComponent(window.location.pathname + window.location.search);
          window.location.assign(`/login?redirect=${currentPath}`);
        }
        return Promise.reject(normalizeApiError(refreshError));
      }
    }

    return Promise.reject(normalizeApiError(error));
  }
);
