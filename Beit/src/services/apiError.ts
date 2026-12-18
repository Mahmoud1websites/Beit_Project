import axios from "axios";
import type { ApiErrorBody } from "../types/auth.types.ts";

export type ParsedApiError = {
  message: string; // a sentence for the whole form
  fieldErrors: Record<string, string>; // field name -> message
  status: number | undefined;
};

// Turns any error into something the UI can show
export function parseApiError(error: unknown): ParsedApiError {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) {
      return {
        message: "Cannot reach the server. Check your connection and try again.",
        fieldErrors: {},
        status: undefined,
      };
    }

    const body = error.response.data;
    const fieldErrors: Record<string, string> = {};
    for (const item of body?.errors ?? []) {
      if (!(item.field in fieldErrors)) {
        fieldErrors[item.field] = item.message;
      }
    }

    return {
      message: body?.message ?? "Something went wrong. Please try again.",
      fieldErrors,
      status: error.response.status,
    };
  }

  return {
    message: "Something went wrong. Please try again.",
    fieldErrors: {},
    status: undefined,
  };
}
