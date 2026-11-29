import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Activity, Boxes, Flag, GitCompare, History, LayoutDashboard, Plug, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { testConnection } from "@/services/flagsmithApi";
import { useStore } from "./store";

const NAV = [
  { to: "/", label: "Overview", icon: LayoutDashboard },
  { to: "/projects", label: "Projects", icon: Boxes },
  { to: "/flags", label: "Feature Flags", icon: Flag },
  { to: "/environments", label: "Environments", icon: GitCompare },
  { to: "/monitoring", label: "Release Monitoring", icon: Activity },
  { to: "/activity", label: "Activity History", icon: History },
] as const;

export function SyncBadge() {
  const { source } = useStore();
  const cls = source === "live" ? "bg-success" : source === "mock" ? "bg-warning" : "bg-muted-foreground";
  const label = source === "live" ? "Live sync" : source === "mock" ? "Offline · mock data" : "Connecting…";
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">
      <span className={`size-2 rounded-full ${cls} ${source === "live" ? "animate-pulse" : ""}`} />{label}
    </span>
  );
}

function ConnectionDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { settings, setSettings } = useStore();
  const [baseUrl, setBaseUrl] = useState(settings.baseUrl);
  const [token, setToken] = useState(settings.token);
  const [result, setResult] = useState<{ ok: boolean; message: string; latencyMs: number } | null>(null);
  const [testing, setTesting] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (o) { setBaseUrl(settings.baseUrl); setToken(settings.token); setResult(null); } onOpenChange(o); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connection Settings</DialogTitle>
          <DialogDescription>Point the console at your Flagsmith proxy backend.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="baseUrl">API Base URL</Label>
            <Input id="baseUrl" value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} className="font-mono" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="token">Flagsmith Organisation API Token</Label>
            <Input id="token" type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="ser.xxxxxxxx" className="font-mono" />
          </div>
          {result && (
            <p className={`rounded-md border px-3 py-2 font-mono text-xs ${result.ok ? "border-success/40 text-success" : "border-destructive/40 text-destructive"}`}>
              {result.ok ? "✓" : "✗"} {result.message} · {result.latencyMs}ms
            </p>
          )}
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" disabled={testing} onClick={async () => { setTesting(true); setResult(await testConnection({ baseUrl, token })); setTesting(false); }}>
            {testing ? "Testing…" : "Test Connection"}
          </Button>
          <Button onClick={() => { setSettings({ baseUrl, token }); onOpenChange(false); }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { refresh } = useStore();
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-sidebar md:flex">
        <div className="flex items-center gap-3 px-5 py-6">
          <div className="grid size-9 place-items-center rounded-md bg-primary font-mono text-sm font-bold text-primary-foreground">KC</div>
          <div className="leading-tight">
            <p className="font-display text-sm font-semibold">Kouravas</p>
            <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">Control Center</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1 px-3">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: true }}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground"
              activeProps={{ className: "bg-sidebar-accent !text-primary" }}>
              <Icon className="size-4" />{label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto px-5 py-5 font-mono text-[11px] text-muted-foreground">Powered by Flagsmith · Team Kouravas</p>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-background/80 px-6 py-3 backdrop-blur">
          <nav className="flex gap-1 overflow-x-auto md:hidden">
            {NAV.map(({ to, icon: Icon, label }) => (
              <Link key={to} to={to} aria-label={label} activeOptions={{ exact: true }} className="rounded-md p-2 text-muted-foreground" activeProps={{ className: "!text-primary bg-accent" }}><Icon className="size-4" /></Link>
            ))}
          </nav>
          <div className="hidden md:block"><SyncBadge /></div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" aria-label="Refresh" onClick={() => void refresh()}><RefreshCw className="size-4" /></Button>
            <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Plug className="size-4" />Connection Settings</Button>
          </div>
        </header>
        <main className="flex-1 px-6 py-8">{children}</main>
      </div>
      <ConnectionDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
