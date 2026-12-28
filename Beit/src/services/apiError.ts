import axios from "axios";
import { translateMessage } from "../features/i18n/serverMessages";
import type { ApiErrorBody } from "../types/auth.types";

export type ParsedApiError = {
  message: string; // a sentence for the whole form
  fieldErrors: Record<string, string>; // field name -> message
  status: number | undefined;
};

// Landlord routes answer `{ error, details }` instead of `{ message }`.
function readErrorText(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null || !("error" in body)) {
    return undefined;
  }
  if ("details" in body && typeof body.details === "object" && body.details) {
    const first = Object.values(body.details).flat()[0];
    if (typeof first === "string") return first;
  }
  return typeof body.error === "string" ? body.error : undefined;
}

// Turns any error into something the UI can show
export function parseApiError(error: unknown): ParsedApiError {
  if (axios.isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) {
      return {
        message: translateMessage(
          "Cannot reach the server. Check your connection and try again."
        ),
        fieldErrors: {},
        status: undefined,
      };
    }

    const body = error.response.data;
    const fieldErrors: Record<string, string> = {};
    for (const item of body?.errors ?? []) {
      if (!(item.field in fieldErrors)) {
        fieldErrors[item.field] = translateMessage(item.message);
      }
    }

    return {
      message: translateMessage(
        body?.message ?? readErrorText(body) ?? "Something went wrong. Please try again."
      ),
      fieldErrors,
      status: error.response.status,
    };
  }

  return {
    message: translateMessage("Something went wrong. Please try again."),
    fieldErrors: {},
    status: undefined,
  };
}
