import axios from "axios";

export interface AuthUser {
  userId: string;
  email: string | null;
  emailConfirmed: boolean;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface GoogleCredential {
  credential: string;
  nonce: string;
}

interface CsrfTokenResponse {
  requestToken: string;
}

interface RegistrationResponse {
  message: string;
}

const authApi = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "https://localhost:7000",
  withCredentials: true,
  timeout: 10_000,
  headers: {
    Accept: "application/json",
  },
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function postWithCsrf<TResponse>(
  path: string,
  body?: unknown,
): Promise<TResponse> {
  const { data } = await authApi.get<CsrfTokenResponse>("/api/auth/csrf");
  if (!data.requestToken) {
    throw new Error("The API did not return a CSRF request token.");
  }

  const response = await authApi.post<TResponse>(path, body, {
    headers: {
      "X-CSRF-TOKEN": data.requestToken,
    },
  });
  return response.data;
}

export async function getCurrentUser(): Promise<AuthUser> {
  const { data } = await authApi.get<AuthUser>("/api/auth/me");
  return data;
}

export async function signIn(credentials: AuthCredentials): Promise<AuthUser> {
  return postWithCsrf<AuthUser>("/api/auth/login", credentials);
}

export async function signInWithGoogle(
  credential: GoogleCredential,
): Promise<AuthUser> {
  return postWithCsrf<AuthUser>("/api/auth/google", credential);
}

export async function registerAccount(
  credentials: AuthCredentials,
): Promise<RegistrationResponse> {
  return postWithCsrf<RegistrationResponse>("/api/auth/register", credentials);
}

export async function signOut(): Promise<void> {
  await postWithCsrf<void>("/api/auth/logout");
}

export function isUnauthorizedApiError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 401;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error)) return fallback;

  const responseData: unknown = error.response?.data;
  if (!isRecord(responseData)) return fallback;

  if (typeof responseData.message === "string") return responseData.message;

  if (isRecord(responseData.errors)) {
    const messages = Object.values(responseData.errors).flatMap((value) =>
      Array.isArray(value)
        ? value.filter(
            (message): message is string => typeof message === "string",
          )
        : typeof value === "string"
          ? [value]
          : [],
    );

    if (messages.length > 0) return messages.join(" ");
  }

  if (typeof responseData.title === "string") return responseData.title;
  return fallback;
}
