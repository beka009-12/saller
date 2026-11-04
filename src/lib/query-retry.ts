import { isAxiosError } from "axios";

const MAX_RETRIES = 3;

// Retrying a 4xx only delays the redirect or error the user needs to see
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (isAxiosError(error)) {
    const status = error.response?.status;
    if (status !== undefined && status >= 400 && status < 500) return false;
  }
  return failureCount < MAX_RETRIES;
}
