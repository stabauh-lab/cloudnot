import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Box, Check, ChevronRight, Cpu, HardDrive, LoaderCircle, MemoryStick } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RESOURCE_PRESETS, SANDBOX_IMAGES, userFacingError, type ProfileRecord, type SandboxRecord } from "@/lib/cloudnet";
import { createSandbox } from "@/lib/cloudnet.functions";
import { cn } from "@/lib/utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile: ProfileRecord;
  sandboxes: SandboxRecord[];
};

export function CreateSandboxDialog({ open, onOpenChange, profile, sandboxes }: Props) {
  const [name, setName] = useState("my-workspace");
  const [image, setImage] = useState<string>(SANDBOX_IMAGES[0].id);
  const [preset, setPreset] = useState(0);
  const [diskGb, setDiskGb] = useState(10);
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const resources = RESOURCE_PRESETS[preset] ?? RESOURCE_PRESETS[0];

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    try {
      const created = await createSandbox({ data: { name, image, cpu: resources.cpu, memoryGb: resources.memoryGb, diskGb } });
      await queryClient.invalidateQueries({ queryKey: ["cloudnet"] });
      toast.success(`${created.name} is ready`);
      onOpenChange(false);
      navigate({ to: "/sandboxes/$sandboxId", params: { sandboxId: created.id } });
    } catch (error) {
      toast.error(userFacingError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(value) => !pending && onOpenChange(value)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-popover p-0 sm:max-w-2xl">
        <div className="border-b border-border bg-secondary/30 px-6 py-5">
          <DialogHeader>
            <div className="mb-2 flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Box className="size-5" /></div>
            <DialogTitle className="text-xl">Create a Linux sandbox</DialogTitle>
            <DialogDescription>A real isolated environment with its own filesystem and resources.</DialogDescription>
          </DialogHeader>
        </div>
        <form onSubmit={submit} className="space-y-6 px-6 pb-6">
          <div className="space-y-2">
            <Label htmlFor="sandbox-name">Sandbox name</Label>
            <Input id="sandbox-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} required className="h-11 bg-background" />
          </div>
          <div className="space-y-2">
            <Label>Linux image</Label>
            <Select value={image} onValueChange={setImage}>
              <SelectTrigger className="h-11 bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>{SANDBOX_IMAGES.map((item) => <SelectItem key={item.id} value={item.id}>{item.name} — {item.detail}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Compute size</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {RESOURCE_PRESETS.map((item, index) => (
                <button type="button" key={item.label} onClick={() => setPreset(index)} className={cn("relative rounded-xl border bg-background p-3 text-left transition-colors", preset === index ? "border-primary bg-primary/5" : "hover:border-input")}>
                  {preset === index && <Check className="absolute right-3 top-3 size-4 text-primary" />}
                  <span className="text-sm font-semibold">{item.label}</span>
                  <span className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><Cpu className="size-3.5" />{item.cpu} vCPU</span>
                  <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><MemoryStick className="size-3.5" />{item.memoryGb} GiB RAM</span>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="disk-size">Storage</Label>
            <Select value={String(diskGb)} onValueChange={(value) => setDiskGb(Number(value))}>
              <SelectTrigger id="disk-size" className="h-11 bg-background"><HardDrive className="mr-2 size-4 text-muted-foreground" /><SelectValue /></SelectTrigger>
              <SelectContent>{[5, 10, 15, 20].map((size) => <SelectItem key={size} value={String(size)}>{size} GiB SSD</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="rounded-xl border border-primary/15 bg-primary/5 p-3 text-xs leading-5 text-muted-foreground">
            Free plan allocation: up to {profile.max_sandboxes} sandboxes, {profile.max_cpu} vCPU, {profile.max_memory_gb} GiB memory, and {profile.max_storage_gb} GiB storage across your account. You currently have {sandboxes.length} sandbox{sandboxes.length === 1 ? "" : "es"}.
          </div>
          <Button type="submit" disabled={pending} className="h-11 w-full font-semibold">
            {pending ? <><LoaderCircle className="animate-spin" />Creating your Linux environment…</> : <>Create sandbox<ChevronRight /></>}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
