export interface ApiErrorResponse {
  error: string;
}

export interface ParsedError {
  message: string;
  status?: number;
}
