import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, SyncBadge } from "@/components/kc/AppShell";
import { FlagTable, Panel } from "@/components/kc/FlagTable";
import { EnvSelect } from "@/components/kc/EnvSelect";
import { useStore } from "@/components/kc/store";
import { ENVIRONMENTS } from "@/services/flagsmithApi";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Overview · Kouravas Control Center" },
    { name: "description", content: "Feature flag KPIs and quick toggles for Team Kouravas." },
    { property: "og:title", content: "Overview · Kouravas Control Center" },
    { property: "og:description", content: "Feature flag KPIs and quick toggles for Team Kouravas." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Overview,
});

function Kpi({ label, value, hint }: { label: string; value: React.ReactNode; hint: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-3 font-display text-3xl font-semibold">{value}</div>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function Overview() {
  const { projects, flags, env } = useStore();
  const active = flags.filter((f) => f.states[env]).length;
  return (
    <>
      <PageHeader title="Overview" subtitle="State of every flag across Team Kouravas."><EnvSelect /></PageHeader>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Total Projects" value={projects.length} hint="Tracked in Flagsmith" />
        <Kpi label="Active Flags" value={<>{active}<span className="text-lg text-muted-foreground">/{flags.length}</span></>} hint={`Enabled in ${env}`} />
        <Kpi label="Environments" value={ENVIRONMENTS.length} hint="Development · Production" />
        <Kpi label="Live Sync Status" value={<SyncBadge />} hint="Backend connection" />
      </div>
      <Panel title="Quick toggles" className="mt-8">
        <FlagTable flags={flags.slice(0, 6)} env={env} />
        <div className="border-t border-border px-4 py-3 text-right"><Link to="/flags" className="text-xs text-primary hover:underline">All flags →</Link></div>
      </Panel>
    </>
  );
}
