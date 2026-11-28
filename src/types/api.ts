export interface ApiErrorBody {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  timestamp: string;
}

export interface ApiSuccessBody<T> {
  ok: true;
  data: T;
  timestamp: string;
}

export type ApiResponseBody<T> = ApiSuccessBody<T> | ApiErrorBody;
