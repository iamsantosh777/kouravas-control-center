import { Switch } from "@/components/ui/switch";
import type { EnvKey, Flag } from "@/services/flagsmithApi";
import { timeAgo, useStore } from "./store";

export function FlagTable({ flags, env }: { flags: Flag[]; env: EnvKey }) {
  const { toggle, projects } = useStore();
  if (!flags.length) return <p className="p-8 text-center text-sm text-muted-foreground">No flags match.</p>;
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="border-b border-border text-left font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          <th className="px-4 py-3 font-medium">Flag</th>
          <th className="hidden px-4 py-3 font-medium lg:table-cell">Project</th>
          <th className="hidden px-4 py-3 font-medium sm:table-cell">Updated</th>
          <th className="px-4 py-3 text-right font-medium">State</th>
        </tr>
      </thead>
      <tbody>
        {flags.map((f) => {
          const on = f.states[env];
          return (
            <tr key={f.id} className="border-b border-border/60 last:border-0 hover:bg-accent/40">
              <td className="px-4 py-3">
                <p className="font-mono text-[13px] text-foreground">{f.id}</p>
                <p className="text-xs text-muted-foreground">{f.description}</p>
              </td>
              <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">{projects.find((p) => p.id === f.projectId)?.name ?? "—"}</td>
              <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground sm:table-cell">{timeAgo(f.updatedAt)}</td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-3">
                  <span className={`font-mono text-xs ${on ? "text-success" : "text-muted-foreground"}`}>{on ? "ON" : "OFF"}</span>
                  <Switch checked={on} aria-label={`Toggle ${f.id}`} onCheckedChange={(v) => void toggle(f.id, env, v)} />
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function Panel({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-border bg-card ${className}`}>
      {title && <h2 className="border-b border-border px-4 py-3 font-mono text-xs uppercase tracking-wider text-muted-foreground">{title}</h2>}
      {children}
    </section>
  );
}
