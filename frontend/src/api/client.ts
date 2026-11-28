/**
 * API client for communicating with the NeuroDetect backend.
 * Provides:
 * - Configurable Backend URL (via VITE_API_BASE_URL env or auto-detected origin/localhost)
 * - Live Connection Health Monitoring (Connected, Disconnected, Connecting, Server Unavailable)
 * - Complete Registration with Institutional & Role fields
 * - Real Authentication, Profile Updates, Verification & Password Recovery
 * - Comprehensive Administrator Dashboard API
 */

const getApiBaseUrl = (): string => {
  // 1. Environment variable if provided during Vite build
  if (import.meta.env.VITE_API_BASE_URL) {
    return (import.meta.env.VITE_API_BASE_URL as string).replace(/\/$/, "");
  }

  // 2. Localhost dev environment
  if (typeof window !== "undefined") {
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
      return "http://localhost:8000";
    }
  }

  // 3. Fallback: current origin or relative
  return "";
};

export const API_BASE = getApiBaseUrl();

// ── Models ────────────────────────────────────────────────────────────────────

export interface User {
  id: number;
  user_id: string;
  email: string;
  name: string;
  institution?: string;
  designation?: string;
  role: "admin" | "researcher" | "demo" | string;
  account_status?: "active" | "disabled" | string;
  email_verified?: number | boolean;
  login_count?: number;
  failed_login_count?: number;
  last_login?: string;
  last_logout?: string;
  last_activity?: string;
  created_at?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  message: string;
  email_delivery?: {
    sent: boolean;
    status: string;
    recipient: string;
  };
}

export interface ApiError {
  error: string;
}

export type ConnectionStatus = "connected" | "connecting" | "disconnected" | "unavailable";

export interface ServerHealthInfo {
  status: ConnectionStatus;
  service?: string;
  version?: string;
  smtp_configured?: boolean;
  smtp_relay?: string;
  timestamp?: string;
}

// ── Token Management ──────────────────────────────────────────────────────────

const TOKEN_KEY = "nd_auth_token";
const USER_KEY = "nd_user";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getCachedUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function setCachedUser(user: User): void {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

// ── Live Backend Connectivity Check ───────────────────────────────────────────

export async function checkBackendConnection(): Promise<ServerHealthInfo> {
  if (!API_BASE) {
    return {
      status: "unavailable",
      service: "NeuroDetect (Static Host)",
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);

    const res = await fetch(`${API_BASE}/api/health`, {
      method: "GET",
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const data = await res.json();
      return {
        status: "connected",
        service: data.service,
        version: data.version,
        smtp_configured: data.smtp_configured,
        smtp_relay: data.smtp_relay,
        timestamp: data.timestamp,
      };
    }
    return { status: "unavailable" };
  } catch (err) {
    return { status: "disconnected" };
  }
}

export async function apiHealth(): Promise<boolean> {
  const info = await checkBackendConnection();
  return info.status === "connected";
}

// ── Core Fetch Wrapper ────────────────────────────────────────────────────────

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ data: T | null; error: string | null }> {
  if (!API_BASE) {
    return {
      data: null,
      error:
        "No backend URL configured. If testing locally, launch backend server with: python -m backend.server",
    };
  }

  const token = getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const json = await res.json();
    if (!res.ok) {
      return { data: null, error: (json as ApiError).error || `HTTP error ${res.status}` };
    }
    return { data: json as T, error: null };
  } catch (err: unknown) {
    return {
      data: null,
      error:
        "Cannot connect to NeuroDetect backend (localhost:8000). Please start the backend server: python -m backend.server",
    };
  }
}

// ── Registration & Authentication API ─────────────────────────────────────────

export interface RegisterPayload {
  email: string;
  name: string;
  password: string;
  confirm_password?: string;
  institution?: string;
  designation?: string;
}

export async function apiRegister(
  payload: RegisterPayload
): Promise<{
  user: User | null;
  message?: string;
  email_delivery?: { sent: boolean; status: string; recipient: string };
  error: string | null;
}> {
  const { data, error } = await apiFetch<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (data) {
    setToken(data.token);
    setCachedUser(data.user);
    return {
      user: data.user,
      message: data.message,
      email_delivery: data.email_delivery,
      error: null,
    };
  }
  return { user: null, error };
}

export async function apiLogin(
  email: string,
  password: string
): Promise<{ user: User | null; message?: string; error: string | null }> {
  const { data, error } = await apiFetch<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });

  if (data) {
    setToken(data.token);
    setCachedUser(data.user);
    return { user: data.user, message: data.message, error: null };
  }
  return { user: null, error };
}

export async function apiLogout(): Promise<void> {
  await apiFetch("/api/auth/logout", { method: "POST" });
  clearToken();
}

export async function apiGetMe(): Promise<User | null> {
  const token = getToken();
  if (!token) return null;

  const { data } = await apiFetch<User>("/api/auth/me");
  if (data) {
    setCachedUser(data);
    return data;
  }
  return null;
}

export async function apiUpdateProfile(payload: {
  name: string;
  institution: string;
  designation: string;
}): Promise<{ user: User | null; error: string | null }> {
  const { data, error } = await apiFetch<{ user: User; message: string }>("/api/auth/profile", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (data) {
    setCachedUser(data.user);
    return { user: data.user, error: null };
  }
  return { user: null, error };
}

// ── Email Verification & Password Recovery ────────────────────────────────────

export async function apiVerifyEmail(token: string): Promise<{ message: string; error: string | null }> {
  const { data, error } = await apiFetch<{ message: string }>("/api/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({ token }),
  });
  return { message: data?.message || "", error };
}

export async function apiResendVerification(): Promise<{ sent: boolean; message: string; error: string | null }> {
  const { data, error } = await apiFetch<{ sent: boolean; message: string }>("/api/auth/resend-verification", {
    method: "POST",
  });
  return { sent: data?.sent || false, message: data?.message || "", error };
}

export async function apiForgotPassword(email: string): Promise<{ message: string; error: string | null }> {
  const { data, error } = await apiFetch<{ message: string }>("/api/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return { message: data?.message || "", error };
}

export async function apiResetPassword(token: string, new_password: string): Promise<{ message: string; error: string | null }> {
  const { data, error } = await apiFetch<{ message: string }>("/api/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, new_password }),
  });
  return { message: data?.message || "", error };
}

// ── Administrator Management API ──────────────────────────────────────────────

export interface AdminMetrics {
  total_users: number;
  verified_users: number;
  unverified_users: number;
  active_accounts: number;
  disabled_accounts: number;
  emails_sent: number;
  emails_failed: number;
  total_logins: number;
}

export async function apiAdminMetrics(): Promise<{ metrics: AdminMetrics | null; error: string | null }> {
  const { data, error } = await apiFetch<AdminMetrics>("/api/admin/metrics");
  return { metrics: data, error };
}

export async function apiAdminListUsers(params?: {
  search?: string;
  status?: string;
  limit?: number;
}): Promise<{ users: User[]; total: number; error: string | null }> {
  let query = "";
  if (params) {
    const sp = new URLSearchParams();
    if (params.search) sp.set("search", params.search);
    if (params.status) sp.set("status", params.status);
    if (params.limit) sp.set("limit", String(params.limit));
    query = "?" + sp.toString();
  }
  const { data, error } = await apiFetch<{ users: User[]; total: number }>(`/api/admin/users${query}`);
  return { users: data?.users || [], total: data?.total || 0, error };
}

export async function apiAdminUserDetail(userId: number): Promise<{ user: any | null; error: string | null }> {
  const { data, error } = await apiFetch<any>(`/api/admin/users/${userId}`);
  return { user: data, error };
}

export async function apiAdminSetUserStatus(
  userId: number,
  status: "active" | "disabled"
): Promise<{ message: string; error: string | null }> {
  const { data, error } = await apiFetch<{ message: string }>(`/api/admin/users/${userId}/status`, {
    method: "POST",
    body: JSON.stringify({ status }),
  });
  return { message: data?.message || "", error };
}

export async function apiAdminSetUserRole(
  userId: number,
  role: "admin" | "researcher" | "demo"
): Promise<{ message: string; error: string | null }> {
  const { data, error } = await apiFetch<{ message: string }>(`/api/admin/users/${userId}/role`, {
    method: "POST",
    body: JSON.stringify({ role }),
  });
  return { message: data?.message || "", error };
}

// ── ML Analysis Pipeline API ──────────────────────────────────────────────────

export interface PredictionInput {
  Age: number;
  EDUC: number;
  SES: number;
  MMSE: number;
  eTIV: number;
  nWBV: number;
  ASF: number;
  "M/F": string;
  subject_id?: string;
}

export interface PredictionResult {
  status: string;
  predicted_label: string;
  predicted_class_index: number;
  assessment_summary: string;
  probabilities: Record<string, number> | null;
  input_features: Record<string, unknown>;
  disclaimer: string;
  record_id: string;
  model_provenance: {
    model_type: string;
    training_timestamp: string;
    dataset_fingerprint: string;
  };
}

export async function apiPredict(
  input: PredictionInput
): Promise<{ result: PredictionResult | null; error: string | null }> {
  const { data, error } = await apiFetch<PredictionResult>("/api/analysis/predict", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return { result: data, error };
}

export async function apiGetRecords(): Promise<{
  records: any[];
  error: string | null;
}> {
  const { data, error } = await apiFetch<{ records: any[]; total: number }>("/api/analysis/records");
  return { records: data?.records || [], error };
}

export async function apiGetModelInfo(): Promise<{
  data: { metadata: Record<string, unknown>; metrics: Record<string, unknown> } | null;
  error: string | null;
}> {
  return apiFetch("/api/model/info");
}
