import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/kc/AppShell";
import { useStore } from "@/components/kc/store";
import { ENVIRONMENTS } from "@/services/flagsmithApi";

export const Route = createFileRoute("/projects")({
  head: () => ({ meta: [
    { title: "Projects · Kouravas Control Center" },
    { name: "description", content: "Flagsmith projects, environments and flag counts." },
    { property: "og:title", content: "Projects · Kouravas Control Center" },
    { property: "og:description", content: "Flagsmith projects, environments and flag counts." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Projects,
});

function Projects() {
  const { projects, flags } = useStore();
  return (
    <>
      <PageHeader title="Projects" subtitle="Every Flagsmith project owned by Team Kouravas." />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((p) => {
          const pf = flags.filter((f) => f.projectId === p.id);
          return (
            <article key={p.id} className="rounded-lg border border-border bg-card p-5">
              <p className="font-mono text-[11px] text-muted-foreground">PRJ-{String(p.id).padStart(3, "0")}</p>
              <h2 className="mt-1 font-display text-lg font-semibold">{p.name}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{p.description}</p>
              <div className="mt-5 space-y-2">
                {ENVIRONMENTS.filter((e) => p.environments.includes(e.key)).map((e) => {
                  const on = pf.filter((f) => f.states[e.key]).length;
                  return (
                    <div key={e.key} className="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm">
                      <span className="flex items-center gap-2"><span className={`size-2 rounded-full ${e.key === "production" ? "bg-primary" : "bg-info"}`} />{e.name}</span>
                      <span className="font-mono text-xs text-muted-foreground">{on}/{pf.length} on</span>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 font-mono text-xs text-muted-foreground">{p.flagCount} flags</p>
            </article>
          );
        })}
      </div>
    </>
  );
}
