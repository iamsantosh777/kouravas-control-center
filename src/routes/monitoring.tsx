import { createFileRoute } from "@tanstack/react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/kc/AppShell";
import { Panel } from "@/components/kc/FlagTable";
import { EnvSelect } from "@/components/kc/EnvSelect";
import { useStore } from "@/components/kc/store";

export const Route = createFileRoute("/monitoring")({
  head: () => ({ meta: [
    { title: "Release Monitoring · Kouravas Control Center" },
    { name: "description", content: "Rollout health, flag ratios and release velocity." },
    { property: "og:title", content: "Release Monitoring · Kouravas Control Center" },
    { property: "og:description", content: "Rollout health, flag ratios and release velocity." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Monitoring,
});

function Gauge({ value }: { value: number }) {
  const r = 80, c = Math.PI * r;
  const color = value >= 75 ? "var(--success)" : value >= 50 ? "var(--warning)" : "var(--destructive)";
  return (
    <svg viewBox="0 0 200 120" className="mx-auto w-full max-w-xs" role="img" aria-label={`Rollout health ${value}%`}>
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--muted)" strokeWidth="16" strokeLinecap="round" />
      <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke={color} strokeWidth="16" strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} style={{ transition: "stroke-dashoffset .6s" }} />
      <text x="100" y="92" textAnchor="middle" className="fill-foreground font-display" fontSize="32" fontWeight="600">{value}%</text>
    </svg>
  );
}

function Monitoring() {
  const { flags, audit, env } = useStore();
  const active = flags.filter((f) => f.states[env]).length;
  const inactive = flags.length - active;
  const ratio = flags.length ? Math.round((active / flags.length) * 100) : 0;
  const inSync = flags.filter((f) => f.states.development === f.states.production).length;
  const health = flags.length ? Math.round((inSync / flags.length) * 100) : 0;

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i));
    return { key: d.toDateString(), label: d.toLocaleDateString("en", { weekday: "short" }), changes: 0 };
  });
  for (const a of audit) { const day = days.find((d) => d.key === new Date(a.at).toDateString()); if (day) day.changes++; }

  return (
    <>
      <PageHeader title="Release Monitoring" subtitle="How safely flags are rolling out."><EnvSelect /></PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Rollout health">
          <div className="p-6"><Gauge value={health} />
            <p className="mt-2 text-center text-xs text-muted-foreground">{inSync} of {flags.length} flags consistent across environments</p></div>
        </Panel>
        <Panel title={`Active vs inactive · ${env}`}>
          <div className="p-6">
            <div className="flex h-4 overflow-hidden rounded-full bg-muted">
              <div className="bg-success transition-all" style={{ width: `${ratio}%` }} />
            </div>
            <div className="mt-4 flex justify-between font-mono text-sm">
              <span className="text-success">{active} active · {ratio}%</span>
              <span className="text-muted-foreground">{inactive} inactive · {100 - ratio}%</span>
            </div>
          </div>
        </Panel>
        <Panel title="Rollout velocity · last 7 days" className="lg:col-span-2">
          <div className="h-64 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={days}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "var(--accent)" }} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 6, color: "var(--foreground)" }} />
                <Bar dataKey="changes" name="Flag changes" fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </>
  );
}
