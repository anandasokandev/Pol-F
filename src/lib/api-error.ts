import axios from "axios";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import type { BackendErrorResponse, NormalizedApiError } from "@/types/api";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly requestId?: string;
  readonly validationErrors?: Record<string, string>;

  constructor(normalized: NormalizedApiError) {
    super(normalized.message);
    this.name = "ApiClientError";
    this.status = normalized.status;
    this.code = normalized.code;
    this.requestId = normalized.requestId;
    this.validationErrors = normalized.validationErrors;
  }
}

const STATUS_FALLBACK_MESSAGES: Record<number, string> = {
  400: "The request could not be processed.",
  401: "Your session has expired. Please sign in again.",
  403: "You do not have permission to perform this action.",
  404: "The requested resource was not found.",
  409: "This record conflicts with an existing entry.",
  422: "Please review the highlighted validation errors.",
  429: "Too many requests. Please wait a moment and try again.",
};

export function normalizeApiError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (axios.isCancel(error)) {
      return new ApiClientError({
        status: 0,
        code: "REQUEST_CANCELLED",
        message: "Request was cancelled.",
      });
    }

    if (!error.response) {
      return new ApiClientError({
        status: 0,
        code: "NETWORK_ERROR",
        message: "Unable to reach the server. Please check your connection.",
      });
    }

    const status = error.response.status;
    const data = error.response.data as Partial<BackendErrorResponse> | undefined;

    const validationErrors: Record<string, string> = {};
    if (Array.isArray(data?.error?.details)) {
      for (const detail of data.error.details) {
        if (detail.field) {
          // Backend sends e.g. "body.email" -> extract "email"
          const fieldName = detail.field.replace(/^(body|query|path)\./, "");
          validationErrors[fieldName] = detail.message;
        }
      }
    }

    const message =
      data?.error?.message ||
      STATUS_FALLBACK_MESSAGES[status] ||
      "An unexpected server error occurred. Please try again.";

    return new ApiClientError({
      status,
      code: data?.error?.code || `HTTP_${status}`,
      message,
      requestId: data?.request_id,
      validationErrors: Object.keys(validationErrors).length > 0 ? validationErrors : undefined,
    });
  }

  return new ApiClientError({
    status: 500,
    code: "UNKNOWN_ERROR",
    message: error instanceof Error ? error.message : "An unexpected error occurred.",
  });
}

export function applyBackendValidationErrors<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>
): boolean {
  const normalized = normalizeApiError(error);
  if (!normalized.validationErrors) {
    return false;
  }

  for (const [field, message] of Object.entries(normalized.validationErrors)) {
    setError(field as Path<TFieldValues>, { type: "server", message });
  }
  return true;
}
