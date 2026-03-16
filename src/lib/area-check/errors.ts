import { AreaCheckErrorCode, AreaCheckErrorResponse, AreaCheckFallback } from "@/lib/area-check/types";

export class AreaCheckError extends Error {
  code: AreaCheckErrorCode;
  retryable: boolean;
  fallback?: AreaCheckFallback;

  constructor(
    code: AreaCheckErrorCode,
    message: string,
    options?: { retryable?: boolean; fallback?: AreaCheckFallback },
  ) {
    super(message);
    this.code = code;
    this.retryable = Boolean(options?.retryable);
    this.fallback = options?.fallback;
  }

  toResponse(state?: string): AreaCheckErrorResponse {
    return {
      errorCode: this.code,
      message: this.message,
      state: state as AreaCheckErrorResponse["state"],
      retryable: this.retryable,
      fallback: this.fallback,
    };
  }
}
