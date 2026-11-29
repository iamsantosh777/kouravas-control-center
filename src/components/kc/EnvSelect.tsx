import { ENVIRONMENTS } from "@/services/flagsmithApi";
import { useStore } from "./store";

export function EnvSelect() {
  const { env, setEnv } = useStore();
  return (
    <div role="radiogroup" aria-label="Environment" className="inline-flex rounded-md border border-border bg-card p-1">
      {ENVIRONMENTS.map((e) => (
        <button key={e.key} role="radio" aria-checked={env === e.key} onClick={() => setEnv(e.key)}
          className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${env === e.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}>
          {e.name}
        </button>
      ))}
    </div>
  );
}
