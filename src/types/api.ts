export interface SuccessResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface MessageResponse {
  success: boolean;
  message: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  current_page: number;
  page_size: number;
  total_records: number;
  total_pages: number;
}

export interface ValidationErrorDetail {
  field: string;
  message: string;
  type: string;
}

export interface BackendErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ValidationErrorDetail[];
  };
  request_id: string;
}

export interface NormalizedApiError {
  status: number;
  code: string;
  message: string;
  requestId?: string;
  validationErrors?: Record<string, string>;
}
