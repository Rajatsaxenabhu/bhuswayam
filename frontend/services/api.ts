import axios, { AxiosProgressEvent, AxiosRequestConfig, AxiosResponse, ResponseType } from "axios";

let isRefreshing = false;
let refreshPromise: Promise<string> | null = null;

type HttpMethod = "GET" | "POST" | "PUT" | "DELETE";

interface RequestOptions {
  headers?: Record<string, string>;
  params?: Record<string, string | number>;
  body?: any;
  authToken?: string;
  responseType?: "json" | "blob" | "text";
  onDownloadProgress?: (progressEvent: AxiosProgressEvent) => void;
  onUploadProgress?: (progressEvent: AxiosProgressEvent) => void;
  signal?: AbortSignal;
}

const TOKEN_URL = process.env.NEXT_PUBLIC_API_URL + "/access_token";


const BACKEND_BASE_URLS: Array<{ prefix: string; baseUrl?: string }> = [
  { prefix: "/api", baseUrl: process.env.NEXT_PUBLIC_API_URL },  
  { prefix: "/fastm", baseUrl: process.env.NEXT_PUBLIC_FAST_URL },
  
];


function resolveUrl(endpoint: string): string {
  if (/^https?:\/\//i.test(endpoint)) return endpoint; // already absolute
  const match = BACKEND_BASE_URLS.find(({ prefix }) => endpoint.startsWith(prefix));
  return match?.baseUrl ? `${match.baseUrl}${endpoint}` : endpoint;
}

function extractMessage(data: any): string {
  if (!data) return "Something went wrong";
  if (typeof data === "string") return data;

  const detail = data?.detail;

  if (!detail) return data?.message ?? data?.error ?? "Something went wrong";

  // FastAPI 422: detail is an array of validation error objects
  if (Array.isArray(detail)) {
    return detail
      .map((err: any) => {
        const loc = Array.isArray(err.loc)
          ? err.loc.filter((l: any) => l !== "body").join(" → ")
          : "";
        const msg = err.msg ?? "Invalid value";
        return loc ? `${loc}: ${msg}` : msg;
      })
      .join("; ");
  }

  // Plain string detail
  if (typeof detail === "string") return detail;

  return data?.message ?? data?.error ?? "Something went wrong";
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly data: any,
  ) {
    super(extractMessage(data));
    this.name = "ApiError";
  }
}

const axiosInstance = axios.create({
  withCredentials: true,
});

async function callBackend(
  method: HttpMethod,
  endpoint: string,
  options: RequestOptions = {},
): Promise<AxiosResponse> {
  const { headers = {}, params, body, authToken, responseType, onDownloadProgress, onUploadProgress, signal } = options;

  const token = authToken;
  const isFormData = body instanceof FormData;

  const axiosResponseType: ResponseType =
    responseType === "blob" ? "blob" :
    responseType === "text" ? "text" : "json";

  const config: AxiosRequestConfig = {
    method,
    url: resolveUrl(endpoint),
    params,
    withCredentials: true,
    responseType: axiosResponseType,
    onDownloadProgress,
    onUploadProgress,
    signal,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(isFormData ? {} : body ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    ...(body ? { data: isFormData ? body : body } : {}), 
  };

  return axiosInstance.request(config);
}

export async function refreshAccessToken(): Promise<string> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;

  refreshPromise = (async () => {
    try {
      const res = await axios.post(`${TOKEN_URL}`, null, {
        withCredentials: true,
      });
      // /access_token returns the JWT as a plain string
      return res.data;
    } catch {
      return "";
    }
  })();

  try {
    return await refreshPromise;
  } finally {
    isRefreshing = false;
    refreshPromise = null;
  }
}

export async function request<T>(
  method: HttpMethod,
  endpoint: string,
  options: RequestOptions = {},
  retry = true,
): Promise<{ status: number; message: T | null }> {
  try {
    const res = await callBackend(method, endpoint, options);
    const data = res.status === 204 ? null : (res.data as T);
    return { status: res.status, message: data };

  } catch (error: any) {
  
    if (axios.isAxiosError(error) && error.response?.status === 401 && retry) {
      const newToken = await refreshAccessToken();

      try {
        const retryRes = await callBackend(method, endpoint, {
          ...options,
          authToken: newToken,
        });
        const data = retryRes.status === 204 ? null : (retryRes.data as T);
        return { status: retryRes.status, message: data };

      } catch (retryError: any) {
        if (axios.isAxiosError(retryError) && retryError.response) {
          throw new ApiError(retryError.response.status, retryError.response.data);
        }
        throw retryError;
      }
    }

    if (axios.isAxiosError(error) && error.response) {
      throw new ApiError(error.response.status, error.response.data);
    }

    throw error;
  }
}

/**
 * Drop-in replacement for `fetch` for backend (/fastm, /api) calls that need to
 * return a raw Response (blobs, streaming, custom error handling). Attaches the
 * Bearer token and retries once with a refreshed token on 401.
 */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const withAuth = (token: string | null | undefined): RequestInit => {
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return { credentials: "include", ...init, headers };
  };

  const url = resolveUrl(input);
  const res = await fetch(url, withAuth(null));
  if (res.status !== 401) return res;

  const newToken = await refreshAccessToken();
  if (!newToken) return res;
  return fetch(url, withAuth(newToken));
}

export const api = {
  get: <T>(url: string, options?: RequestOptions) =>
    request<T>("GET", url, options),

  post: <T>(url: string, options?: RequestOptions) =>
    request<T>("POST", url, options),

  put: <T>(url: string, options?: RequestOptions) =>
    request<T>("PUT", url, options),

  delete: <T>(url: string, options?: RequestOptions) =>
    request<T>("DELETE", url, options),
};