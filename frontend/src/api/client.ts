/**
 * API client for communicating with the NeuroDetect backend.
 * Provides:
 * - Configurable Backend URL (via VITE_API_BASE_URL env or auto-detected origin/localhost)
 * - Live Connection Health Monitoring (Connected, Disconnected, Connecting, Server Unavailable)
 * - Complete Registration with Institutional & Role fields
 * - Real Authentication, Profile Updates, Verification & Password Recovery
 * - Comprehensive Administrator Dashboard API
 */

export const DEFAULT_PRODUCTION_API_URL = "https://neurodetect-api-xcxc.onrender.com";

/**
 * Resolves the active backend API base URL using priority order:
 * 1. User manual override stored in localStorage ('nd_backend_url') — ignored if insecure http:// on an https:// page
 * 2. Vite environment variable (import.meta.env.VITE_API_BASE_URL)
 * 3. Localhost and private network auto-detection (port 8000)
 * 4. Deployed production default (https://neurodetect-api-xcxc.onrender.com)
 */
export function getApiBaseUrl(): string {
  const isHttpsPage =
    typeof window !== "undefined" && window.location.protocol === "https:";

  // 1. Explicit user override in localStorage
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem("nd_backend_url");
    if (saved && saved.trim()) {
      const cleanSaved = saved.trim().replace(/\/$/, "");
      if (isHttpsPage && cleanSaved.startsWith("http://")) {
        // Clear stale HTTP override (e.g. http://localhost:8000) so HTTPS sites never hit Mixed Content
        localStorage.removeItem("nd_backend_url");
      } else {
        return cleanSaved;
      }
    }
  }

  // 2. Build-time / Dev-time environment variable
  if (import.meta.env.VITE_API_BASE_URL) {
    const envUrl = (import.meta.env.VITE_API_BASE_URL as string).trim().replace(/\/$/, "");
    if (!(isHttpsPage && envUrl.startsWith("http://"))) {
      return envUrl;
    }
  }

  // 3. Local development auto-detection (localhost, 127.0.0.1, 0.0.0.0, LAN IP, or dev mode)
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    const isLocal =
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "0.0.0.0" ||
      host === "::1" ||
      host.endsWith(".local") ||
      /^192\.168\.\d+\.\d+$/.test(host) ||
      /^10\.\d+\.\d+\.\d+$/.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/.test(host);

    if (isLocal) {
      return `http://${host === "0.0.0.0" ? "localhost" : host}:8000`;
    }
  }

  // 4. Deployed static host default (Render production backend)
  return DEFAULT_PRODUCTION_API_URL;
}

export function setCustomBackendUrl(url: string): void {
  if (typeof window === "undefined") return;
  const clean = url.trim().replace(/\/$/, "");
  if (!clean) {
    localStorage.removeItem("nd_backend_url");
  } else {
    localStorage.setItem("nd_backend_url", clean);
  }
}

export function getCustomBackendUrl(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("nd_backend_url");
}

export function clearCustomBackendUrl(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("nd_backend_url");
}

// Deprecated alias for backwards compatibility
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
  const base = getApiBaseUrl();

  if (!base) {
    return {
      status: "unavailable",
      service: "Static Host (No API endpoint configured)",
    };
  }

  // Detect Mixed Content: HTTPS page attempting to access HTTP backend
  if (
    typeof window !== "undefined" &&
    window.location.protocol === "https:" &&
    base.startsWith("http://")
  ) {
    return {
      status: "unavailable",
      service: "Mixed Content: HTTPS page cannot call unencrypted HTTP backend",
    };
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(`${base}/api/health`, {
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
    return { status: "disconnected" };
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
  const base = getApiBaseUrl();

  if (!base) {
    return {
      data: null,
      error:
        "No backend URL configured. If testing locally, launch backend server with: python -m backend.server. If on GitHub Pages, click 'Configure Endpoint' above to set your backend URL.",
    };
  }

  // Mixed Content check
  if (
    typeof window !== "undefined" &&
    window.location.protocol === "https:" &&
    base.startsWith("http://")
  ) {
    return {
      data: null,
      error:
        "Browser Security Notice: Browsing over HTTPS (e.g. GitHub Pages) blocks calls to unencrypted HTTP local servers. To connect, use an HTTPS backend endpoint (or cloud tunnel), or run the frontend locally: npm run dev on http://localhost:3000.",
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
    const timeout = setTimeout(() => controller.abort(), 25000);

    const res = await fetch(`${base}${path}`, {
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
        `Cannot connect to NeuroDetect backend (${base}). Please verify server is running: python -m backend.server`,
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

export async function apiDeleteRecord(
  recordId: string
): Promise<{ deleted: boolean; error: string | null }> {
  const { data, error } = await apiFetch<{ deleted: boolean }>(
    `/api/analysis/records/${encodeURIComponent(recordId)}`,
    { method: "DELETE" }
  );
  return { deleted: Boolean(data?.deleted), error };
}

export async function apiGetModelInfo(): Promise<{
  data: { metadata: Record<string, unknown>; metrics: Record<string, unknown> } | null;
  error: string | null;
}> {
  return apiFetch("/api/model/info");
}

export interface SignalPsdResult {
  channels: string[];
  channel_count: number;
  sampling_rate_hz: number;
  sample_count: number;
  features: {
    thetaBetaRatio: number;
    spectralEntropy: number;
    peakAlphaFrequency: number;
    relativeAlphaPower: number;
    meanAmplitude: number;
  };
  bandPowers: Array<{
    band: "Delta (0.5-4Hz)" | "Theta (4-8Hz)" | "Alpha (8-13Hz)" | "Beta (13-30Hz)" | "Gamma (30-45Hz)";
    patientPower: number;
    cohortMedian: number;
    unit: string;
  }>;
  previewWaveforms: Record<string, number[]>;
}

export async function apiExtractSignalPsd(
  file: File,
  samplingRate: number = 256
): Promise<{ data: SignalPsdResult | null; error: string | null }> {
  const base = getApiBaseUrl();
  if (!base) return { data: null, error: "Backend URL not configured." };
  const form = new FormData();
  form.append("file", file);
  form.append("sampling_rate", String(samplingRate));

  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  try {
    const res = await fetch(`${base}/api/analysis/signal-psd`, {
      method: "POST",
      headers,
      body: form,
    });
    const json = await res.json();
    if (!res.ok) return { data: null, error: json.error || `HTTP ${res.status}` };
    return { data: json as SignalPsdResult, error: null };
  } catch (err: any) {
    return { data: null, error: err?.message || "Failed to upload signal file." };
  }
}
