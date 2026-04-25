import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";

export const API_BASE = "http://localhost:4000";

let getAccessToken: () => string | null = () => null;
let setAccessToken: (token: string | null) => void = () => undefined;
let onAuthFailure: () => void = () => undefined;

export function configureApiClient(opts: {
  getAccessToken: () => string | null;
  setAccessToken: (token: string | null) => void;
  onAuthFailure: () => void;
}) {
  getAccessToken = opts.getAccessToken;
  setAccessToken = opts.setAccessToken;
  onAuthFailure = opts.onAuthFailure;
}

export const api: AxiosInstance = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) {
    config.headers.set("Authorization", `Bearer ${token}`);
  }
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function tryRefresh(): Promise<string | null> {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    try {
      const res = await axios.post<{
        success: boolean;
        data?: { accessToken: string };
      }>(`${API_BASE}/auth/refresh`, {}, { withCredentials: true });
      const token = res.data.data?.accessToken ?? null;
      setAccessToken(token);
      return token;
    } catch {
      setAccessToken(null);
      return null;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

api.interceptors.response.use(
  (res: AxiosResponse) => res,
  async (error: { response?: { status?: number }; config?: InternalAxiosRequestConfig & { _retried?: boolean } }) => {
    const original = error.config;
    const status = error.response?.status;

    if (status === 401 && original && !original._retried) {
      original._retried = true;
      const token = await tryRefresh();
      if (token) {
        original.headers?.set?.("Authorization", `Bearer ${token}`);
        return api.request(original);
      }
      onAuthFailure();
    }
    return Promise.reject(error);
  },
);

export async function silentRefresh(): Promise<string | null> {
  return tryRefresh();
}

export function extractApiError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined;
    return data?.error ?? err.message ?? "Request failed";
  }
  if (err instanceof Error) return err.message;
  return "Unknown error";
}
