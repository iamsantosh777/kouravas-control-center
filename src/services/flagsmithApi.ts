/**
 * Flagsmith API service. Every call tries the configured backend first and
 * falls back to in-memory mock data when it is unreachable.
 */
export type EnvKey = "development" | "production";
export const ENVIRONMENTS: { key: EnvKey; name: string }[] = [
  { key: "development", name: "Development" },
  { key: "production", name: "Production" },
];

export interface Project { id: number; name: string; description: string; environments: EnvKey[]; flagCount: number }
export interface Flag {
  id: string; description: string; projectId: number;
  states: Record<EnvKey, boolean>; createdAt: string; updatedAt: string;
}
export interface AuditEntry { id: string; actor: string; action: "toggled" | "created"; flagId: string; env: EnvKey; detail: string; at: string }
export interface ConnectionSettings { baseUrl: string; token: string }
export type Source = "live" | "mock";
export interface Result<T> { data: T; source: Source }

export const DEFAULT_SETTINGS: ConnectionSettings = { baseUrl: "http://localhost:5000/api", token: "" };
const SETTINGS_KEY = "kouravas.connection";

export function loadSettings(): ConnectionSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<ConnectionSettings>) } : DEFAULT_SETTINGS;
  } catch { return DEFAULT_SETTINGS; }
}
export function saveSettings(s: ConnectionSettings) {
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

/* ---------------- mock data ---------------- */
const now = Date.now();
const ago = (min: number) => new Date(now - min * 60_000).toISOString();
const mk = (id: string, description: string, projectId: number, dev: boolean, prod: boolean, min: number): Flag =>
  ({ id, description, projectId, states: { development: dev, production: prod }, createdAt: ago(min * 6), updatedAt: ago(min) });

const mock = {
  projects: [
    { id: 1, name: "Hastinapura Web", description: "Customer-facing web storefront", environments: ["development", "production"] },
    { id: 2, name: "Chakravyuh API", description: "Core platform services and gateways", environments: ["development", "production"] },
    { id: 3, name: "Gandiva Mobile", description: "iOS and Android companion apps", environments: ["development", "production"] },
  ] as Omit<Project, "flagCount">[],
  flags: [
    mk("new_checkout_flow", "Redesigned three-step checkout", 1, true, true, 12),
    mk("dark_mode_default", "Ship dark theme as the default", 1, true, false, 40),
    mk("search_v2", "Vector-backed product search", 1, true, false, 95),
    mk("rate_limit_strict", "Tighter per-key API rate limits", 2, true, true, 180),
    mk("graphql_gateway", "Expose GraphQL alongside REST", 2, false, false, 300),
    mk("audit_streaming", "Stream audit events to the data lake", 2, true, true, 420),
    mk("push_notifications", "Rich push notifications", 3, true, true, 600),
    mk("offline_mode", "Offline cart and wishlist sync", 3, true, false, 900),
    mk("biometric_login", "Face / fingerprint sign-in", 3, false, false, 1400),
  ],
  audit: [
    { id: "a1", actor: "duryodhana", action: "toggled", flagId: "new_checkout_flow", env: "production", detail: "OFF → ON", at: ago(12) },
    { id: "a2", actor: "karna", action: "toggled", flagId: "dark_mode_default", env: "development", detail: "OFF → ON", at: ago(40) },
    { id: "a3", actor: "dushasana", action: "created", flagId: "search_v2", env: "development", detail: "Initial state ON", at: ago(95) },
    { id: "a4", actor: "shakuni", action: "toggled", flagId: "rate_limit_strict", env: "production", detail: "OFF → ON", at: ago(180) },
    { id: "a5", actor: "karna", action: "toggled", flagId: "graphql_gateway", env: "development", detail: "ON → OFF", at: ago(300) },
    { id: "a6", actor: "duryodhana", action: "toggled", flagId: "push_notifications", env: "production", detail: "OFF → ON", at: ago(600) },
  ] as AuditEntry[],
};

/* ---------------- transport ---------------- */
async function request<T>(s: ConnectionSettings, path: string, init: RequestInit = {}): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 3000);
  try {
    const res = await fetch(`${s.baseUrl.replace(/\/$/, "")}${path}`, {
      ...init,
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json", ...(s.token ? { Authorization: `Token ${s.token}` } : {}), ...init.headers },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally { clearTimeout(timer); }
}
async function withFallback<T>(live: () => Promise<T>, fallback: () => T): Promise<Result<T>> {
  try { return { data: await live(), source: "live" }; }
  catch { return { data: fallback(), source: "mock" }; }
}
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/* ---------------- public API ---------------- */
export async function testConnection(s: ConnectionSettings): Promise<{ ok: boolean; message: string; latencyMs: number }> {
  const t0 = performance.now();
  try {
    await request(s, "/health");
    return { ok: true, message: "Connected to backend", latencyMs: Math.round(performance.now() - t0) };
  } catch (e) {
    return { ok: false, message: e instanceof Error && e.name !== "AbortError" ? `Unreachable (${e.message})` : "Unreachable (timed out)", latencyMs: Math.round(performance.now() - t0) };
  }
}

export const getProjects = (s: ConnectionSettings) =>
  withFallback(() => request<Project[]>(s, "/projects"), () =>
    mock.projects.map((p) => ({ ...p, flagCount: mock.flags.filter((f) => f.projectId === p.id).length })));

export const getFlags = (s: ConnectionSettings) =>
  withFallback(() => request<Flag[]>(s, "/flags"), () => clone(mock.flags));

export const getAuditLog = (s: ConnectionSettings) =>
  withFallback(() => request<AuditEntry[]>(s, "/audit"), () => clone(mock.audit));

export async function toggleFlag(s: ConnectionSettings, flagId: string, env: EnvKey, enabled: boolean, actor: string) {
  return withFallback(
    () => request<Flag>(s, `/flags/${encodeURIComponent(flagId)}/toggle`, { method: "PUT", body: JSON.stringify({ environment: env, enabled }) }),
    () => {
      const f = mock.flags.find((x) => x.id === flagId);
      if (!f) throw new Error("Flag not found");
      const before = f.states[env];
      f.states[env] = enabled; f.updatedAt = new Date().toISOString();
      mock.audit.unshift({ id: crypto.randomUUID(), actor, action: "toggled", flagId, env, detail: `${before ? "ON" : "OFF"} → ${enabled ? "ON" : "OFF"}`, at: f.updatedAt });
      return clone(f);
    });
}

export interface NewFlag { id: string; description: string; projectId: number; env: EnvKey; enabled: boolean }
export async function createFlag(s: ConnectionSettings, input: NewFlag, actor: string) {
  return withFallback(
    () => request<Flag>(s, "/flags", { method: "POST", body: JSON.stringify(input) }),
    () => {
      if (mock.flags.some((f) => f.id === input.id)) throw new Error(`Flag "${input.id}" already exists`);
      const ts = new Date().toISOString();
      const f: Flag = { id: input.id, description: input.description, projectId: input.projectId,
        states: { development: false, production: false, [input.env]: input.enabled } as Record<EnvKey, boolean>, createdAt: ts, updatedAt: ts };
      mock.flags.unshift(f);
      mock.audit.unshift({ id: crypto.randomUUID(), actor, action: "created", flagId: f.id, env: input.env, detail: `Initial state ${input.enabled ? "ON" : "OFF"}`, at: ts });
      return clone(f);
    });
}
