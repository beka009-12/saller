import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";
import { shouldRetryQuery } from "@/src/lib/query-retry";

const httpError = (status: number) =>
  new AxiosError("failed", undefined, undefined, undefined, {
    status,
    data: {},
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

describe("shouldRetryQuery", () => {
  it.each([401, 403, 404])("gives up immediately on %i", (status) => {
    expect(shouldRetryQuery(0, httpError(status))).toBe(false);
  });

  it("retries a server error up to three times", () => {
    expect(shouldRetryQuery(0, httpError(500))).toBe(true);
    expect(shouldRetryQuery(2, httpError(500))).toBe(true);
    expect(shouldRetryQuery(3, httpError(500))).toBe(false);
  });

  it("retries a network failure", () => {
    expect(shouldRetryQuery(0, new AxiosError("Network Error"))).toBe(true);
  });
});
