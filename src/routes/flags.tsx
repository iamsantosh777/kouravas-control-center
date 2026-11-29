import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/kc/AppShell";
import { FlagTable, Panel } from "@/components/kc/FlagTable";
import { EnvSelect } from "@/components/kc/EnvSelect";
import { useStore } from "@/components/kc/store";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/flags")({
  head: () => ({ meta: [
    { title: "Feature Flags · Kouravas Control Center" },
    { name: "description", content: "Search, create and toggle feature flags per environment." },
    { property: "og:title", content: "Feature Flags · Kouravas Control Center" },
    { property: "og:description", content: "Search, create and toggle feature flags per environment." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Flags,
});

function CreateFlagDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { create, projects, env } = useStore();
  const [id, setId] = useState("");
  const [description, setDescription] = useState("");
  const [enabled, setEnabled] = useState(false);
  const [projectId, setProjectId] = useState<number>(1);
  const valid = /^[a-z0-9_]{3,64}$/.test(id);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Flag</DialogTitle>
          <DialogDescription>Initial state applies to {env}; other environments start OFF.</DialogDescription>
        </DialogHeader>
        <form id="create-flag" className="space-y-4" onSubmit={async (e) => {
          e.preventDefault(); if (!valid) return;
          if (await create({ id, description, projectId, env, enabled })) { setId(""); setDescription(""); setEnabled(false); onOpenChange(false); }
        }}>
          <div className="space-y-2">
            <Label htmlFor="flag-id">Flag ID</Label>
            <Input id="flag-id" value={id} onChange={(e) => setId(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "_"))} placeholder="new_feature_name" className="font-mono" />
            <p className="text-xs text-muted-foreground">Lowercase letters, numbers and underscores, 3–64 characters.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="flag-desc">Description</Label>
            <Textarea id="flag-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this flag control?" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="flag-project">Project</Label>
            <select id="flag-project" value={projectId} onChange={(e) => setProjectId(Number(e.target.value))}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm">
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
            <Label htmlFor="flag-state">Initial state: {enabled ? "ON" : "OFF"}</Label>
            <Switch id="flag-state" checked={enabled} onCheckedChange={setEnabled} />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="create-flag" disabled={!valid}>Create flag</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Flags() {
  const { flags, env } = useStore();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const needle = q.trim().toLowerCase();
  const shown = flags.filter((f) => !needle || f.id.includes(needle) || f.description.toLowerCase().includes(needle));
  return (
    <>
      <PageHeader title="Feature Flags" subtitle="Changes apply instantly to the selected environment.">
        <Button onClick={() => setOpen(true)}><Plus className="size-4" />Create New Flag</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search flags…" aria-label="Search flags" className="pl-9" />
        </div>
        <EnvSelect />
      </div>
      <Panel><FlagTable flags={shown} env={env} /></Panel>
      <CreateFlagDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
