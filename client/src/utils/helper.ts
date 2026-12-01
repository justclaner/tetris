import axios from "axios";

import type { ApiErrorResponse, ParsedError } from "./types";

export const handleApiError = (error: unknown): ParsedError => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    if (error.response) {
      return {
        message:
          error.response.data?.error ||
          `Request failed with status ${error.response.status}`,
        status: error.response.status,
      };
    }

    if (error.request) {
      return { message: error.message };
    }
  }

  if (error instanceof Error) {
    return { message: error.message };
  }

  return { message: "An unexpected message occurred." };
};
