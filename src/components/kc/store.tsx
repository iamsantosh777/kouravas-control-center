import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import * as api from "@/services/flagsmithApi";
import type { AuditEntry, ConnectionSettings, EnvKey, Flag, NewFlag, Project, Source } from "@/services/flagsmithApi";

const ACTOR = "kourava.admin";

interface Ctx {
  settings: ConnectionSettings; setSettings: (s: ConnectionSettings) => void;
  source: Source | "loading"; projects: Project[]; flags: Flag[]; audit: AuditEntry[];
  env: EnvKey; setEnv: (e: EnvKey) => void;
  refresh: () => Promise<void>;
  toggle: (id: string, env: EnvKey, on: boolean) => Promise<void>;
  create: (f: NewFlag) => Promise<boolean>;
}
const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettingsState] = useState<ConnectionSettings>(api.DEFAULT_SETTINGS);
  const [source, setSource] = useState<Source | "loading">("loading");
  const [projects, setProjects] = useState<Project[]>([]);
  const [flags, setFlags] = useState<Flag[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [env, setEnv] = useState<EnvKey>("development");

  const load = useCallback(async (s: ConnectionSettings) => {
    const [p, f, a] = await Promise.all([api.getProjects(s), api.getFlags(s), api.getAuditLog(s)]);
    setProjects(p.data); setFlags(f.data); setAudit(a.data);
    setSource(p.source === "live" && f.source === "live" ? "live" : "mock");
  }, []);

  useEffect(() => { const s = api.loadSettings(); setSettingsState(s); void load(s); }, [load]);

  const setSettings = (s: ConnectionSettings) => { api.saveSettings(s); setSettingsState(s); setSource("loading"); void load(s); };

  const toggle = async (id: string, e: EnvKey, on: boolean) => {
    setFlags((fs) => fs.map((f) => (f.id === id ? { ...f, states: { ...f.states, [e]: on } } : f)));
    try {
      await api.toggleFlag(settings, id, e, on, ACTOR);
      const a = await api.getAuditLog(settings); setAudit(a.data);
      toast.success(`${id} is now ${on ? "ON" : "OFF"} in ${e}`);
    } catch (err) {
      setFlags((fs) => fs.map((f) => (f.id === id ? { ...f, states: { ...f.states, [e]: !on } } : f)));
      toast.error(err instanceof Error ? err.message : "Toggle failed");
    }
  };

  const create = async (input: NewFlag) => {
    try {
      const r = await api.createFlag(settings, input, ACTOR);
      setFlags((fs) => [r.data, ...fs]);
      const [a, p] = await Promise.all([api.getAuditLog(settings), api.getProjects(settings)]);
      setAudit(a.data); setProjects(p.data);
      toast.success(`Flag ${input.id} created`);
      return true;
    } catch (err) { toast.error(err instanceof Error ? err.message : "Create failed"); return false; }
  };

  return (
    <StoreCtx.Provider value={{ settings, setSettings, source, projects, flags, audit, env, setEnv, refresh: () => load(settings), toggle, create }}>
      {children}
    </StoreCtx.Provider>
  );
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
