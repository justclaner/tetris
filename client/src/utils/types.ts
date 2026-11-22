export interface ApiErrorResponse {
  error: string;
}

export interface ParsedError {
  message: string;
  status?: number;
}

export interface Vector2 {
  x: number;
  y: number;
}
