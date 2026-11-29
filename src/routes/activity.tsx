import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageHeader } from "@/components/kc/AppShell";
import { Panel } from "@/components/kc/FlagTable";
import { timeAgo, useStore } from "@/components/kc/store";

export const Route = createFileRoute("/activity")({
  head: () => ({ meta: [
    { title: "Activity History · Kouravas Control Center" },
    { name: "description", content: "Audit feed of who toggled or created flags and when." },
    { property: "og:title", content: "Activity History · Kouravas Control Center" },
    { property: "og:description", content: "Audit feed of who toggled or created flags and when." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Activity,
});

function Activity() {
  const { audit, refresh } = useStore();
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => { tick((n) => n + 1); void refresh(); }, 15000); return () => clearInterval(t); }, [refresh]);
  return (
    <>
      <PageHeader title="Activity History" subtitle="Live audit feed · refreshes every 15 seconds." />
      <Panel>
        <ol>
          {audit.map((a) => (
            <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-4 border-b border-border/60 px-4 py-4 last:border-0">
              <span className={`mt-1.5 size-2 rounded-full ${a.action === "created" ? "bg-info" : "bg-primary"}`} />
              <div className="min-w-0">
                <p className="text-sm"><span className="font-medium">{a.actor}</span> <span className="text-muted-foreground">{a.action}</span> <span className="font-mono text-[13px]">{a.flagId}</span></p>
                <p className="mt-0.5 font-mono text-xs text-muted-foreground">{a.env} · {a.detail}</p>
              </div>
              <time dateTime={a.at} title={new Date(a.at).toLocaleString()} className="font-mono text-xs text-muted-foreground">{timeAgo(a.at)}</time>
            </li>
          ))}
        </ol>
      </Panel>
    </>
  );
}
