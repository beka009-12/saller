import { AxiosError, AxiosHeaders, type AxiosRequestConfig } from "axios";

type RouteHandler = (config: AxiosRequestConfig) => unknown;

let routes: Record<string, RouteHandler> = {};
let calls: AxiosRequestConfig[] = [];

const routeKey = (config: AxiosRequestConfig) => `${config.method?.toUpperCase()} ${config.url}`;

export function mockRoutes(next: Record<string, RouteHandler>): void {
  routes = next;
  calls = [];
}

export const apiCalls = (key: string): AxiosRequestConfig[] =>
  calls.filter((call) => routeKey(call) === key);

export function httpFailure(status: number, message = "Ошибка"): AxiosError {
  return new AxiosError(message, undefined, undefined, undefined, {
    status,
    data: { message },
    statusText: "",
    headers: {},
    config: { headers: new AxiosHeaders() },
  });
}

// Stands in for src/api/index.ts: the generated hooks and React Query stay real
export const apiModuleMock = {
  api: {},
  customInstance: async (config: AxiosRequestConfig) => {
    calls.push(config);
    const handler = routes[routeKey(config)];
    if (!handler) throw new Error(`Unexpected API call: ${routeKey(config)}`);
    return handler(config);
  },
};
