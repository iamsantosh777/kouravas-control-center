import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/kc/AppShell";
import { Panel } from "@/components/kc/FlagTable";
import { useStore } from "@/components/kc/store";
import { Switch } from "@/components/ui/switch";

export const Route = createFileRoute("/environments")({
  head: () => ({ meta: [
    { title: "Environments · Kouravas Control Center" },
    { name: "description", content: "Compare flag states between Development and Production." },
    { property: "og:title", content: "Environments · Kouravas Control Center" },
    { property: "og:description", content: "Compare flag states between Development and Production." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Environments,
});

function Environments() {
  const { flags, toggle } = useStore();
  const drift = flags.filter((f) => f.states.development !== f.states.production).length;
  return (
    <>
      <PageHeader title="Environments" subtitle="Development vs Production, side by side.">
        <span className="rounded-full border border-warning/40 px-3 py-1 font-mono text-xs text-warning">{drift} flags drifted</span>
      </PageHeader>
      <Panel>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              <th className="px-4 py-3 font-medium">Flag</th>
              <th className="px-4 py-3 text-center font-medium">Development</th>
              <th className="px-4 py-3 text-center font-medium">Production</th>
              <th className="px-4 py-3 text-right font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {flags.map((f) => {
              const same = f.states.development === f.states.production;
              return (
                <tr key={f.id} className={`border-b border-border/60 last:border-0 ${same ? "" : "bg-warning/5"}`}>
                  <td className="px-4 py-3 font-mono text-[13px]">{f.id}</td>
                  {(["development", "production"] as const).map((e) => (
                    <td key={e} className="px-4 py-3 text-center">
                      <Switch checked={f.states[e]} aria-label={`Toggle ${f.id} in ${e}`} onCheckedChange={(v) => void toggle(f.id, e, v)} />
                    </td>
                  ))}
                  <td className={`px-4 py-3 text-right font-mono text-xs ${same ? "text-muted-foreground" : "text-warning"}`}>{same ? "in sync" : "drift"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
    </>
  );
}
