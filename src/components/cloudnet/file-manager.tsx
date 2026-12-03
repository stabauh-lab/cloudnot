import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Download, File, FilePenLine, Folder, FolderPlus, LoaderCircle, RefreshCw, Save, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { listFiles, makeFolder, readFile, removeFile, writeFile } from "@/lib/cloudnet.functions";
import { formatBytes, formatDate, userFacingError, type SandboxFile } from "@/lib/cloudnet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function FileManager({ sandboxId }: { sandboxId: string }) {
  const [path, setPath] = useState(".");
  const [editor, setEditor] = useState<{ path: string; content: string } | null>(null);
  const [pending, setPending] = useState(false);
  const uploadRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const filesQuery = useQuery({ queryKey: ["cloudnet", "files", sandboxId, path], queryFn: () => listFiles({ data: { sandboxId, path } }), retry: 1 });
  const files = [...(filesQuery.data ?? [])].sort((a, b) => Number(b.isDir) - Number(a.isDir) || a.name.localeCompare(b.name));

  async function refresh() { await queryClient.invalidateQueries({ queryKey: ["cloudnet", "files", sandboxId] }); }
  async function operation(work: () => Promise<unknown>, success: string): Promise<boolean> {
    setPending(true);
    try { await work(); toast.success(success); await refresh(); return true; }
    catch (error) { toast.error(userFacingError(error)); return false; }
    finally { setPending(false); }
  }
  function parentPath() {
    if (path === "." || path === "/") return;
    const normalized = path.replace(/\/$/, "");
    const parent = normalized.slice(0, normalized.lastIndexOf("/"));
    setPath(parent || (normalized.startsWith("/") ? "/" : "."));
  }
  function join(name: string) { return path === "." ? name : `${path.replace(/\/$/, "")}/${name}`; }
  function newFolder() {
    const name = window.prompt("Folder name");
    if (!name) return;
    void operation(() => makeFolder({ data: { sandboxId, path: join(name) } }), "Folder created");
  }
  async function openFile(file: SandboxFile) {
    if (file.isDir) { setPath(file.path); return; }
    setPending(true);
    try { const result = await readFile({ data: { sandboxId, path: file.path } }); setEditor({ path: file.path, content: result.content }); }
    catch (error) { toast.error(userFacingError(error)); }
    finally { setPending(false); }
  }
  async function download(file: SandboxFile) {
    setPending(true);
    try {
      const result = await readFile({ data: { sandboxId, path: file.path } });
      const binary = atob(result.base64); const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes])); const anchor = document.createElement("a");
      anchor.href = url; anchor.download = file.name; anchor.click(); URL.revokeObjectURL(url);
    } catch (error) { toast.error(userFacingError(error)); }
    finally { setPending(false); }
  }
  function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Files must be 5 MB or smaller."); return; }
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = String(reader.result).split(",")[1] ?? "";
      void operation(() => writeFile({ data: { sandboxId, path: join(file.name), content: base64, encoding: "base64" } }), `${file.name} uploaded`);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card/50">
      <div className="flex flex-col gap-3 border-b border-border bg-secondary/20 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-2"><Button variant="ghost" size="icon" onClick={parentPath} disabled={path === "." || path === "/"} aria-label="Parent folder"><ArrowLeft /></Button><div className="min-w-0"><p className="text-xs font-semibold">Sandbox files</p><p className="truncate font-mono text-[10px] text-muted-foreground">{path}</p></div></div>
        <div className="flex flex-wrap gap-1"><input ref={uploadRef} type="file" className="hidden" onChange={upload} /><Button variant="ghost" size="sm" onClick={() => uploadRef.current?.click()} disabled={pending}><Upload />Upload</Button><Button variant="ghost" size="sm" onClick={newFolder} disabled={pending}><FolderPlus />New folder</Button><Button variant="ghost" size="icon" onClick={() => filesQuery.refetch()} aria-label="Refresh files"><RefreshCw className={filesQuery.isRefetching ? "animate-spin" : ""} /></Button></div>
      </div>
      {filesQuery.isLoading ? <div className="flex h-72 items-center justify-center"><LoaderCircle className="animate-spin text-primary" /></div> : filesQuery.isError ? <div className="flex h-72 flex-col items-center justify-center p-6 text-center"><p className="text-sm text-destructive">{userFacingError(filesQuery.error)}</p><Button variant="outline" size="sm" className="mt-4" onClick={() => filesQuery.refetch()}>Try again</Button></div> : <div className="min-h-72 divide-y divide-border">{files.length === 0 ? <p className="p-10 text-center text-sm text-muted-foreground">This folder is empty.</p> : files.map((file) => <div key={file.path} className="group flex items-center gap-3 px-3 py-3 hover:bg-secondary/20 sm:px-4"><button onClick={() => openFile(file)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", file.isDir ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground")}>{file.isDir ? <Folder className="size-4" /> : <File className="size-4" />}</span><span className="min-w-0"><span className="block truncate text-xs font-medium">{file.name}</span><span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">{file.isDir ? "Folder" : formatBytes(file.size)} · {formatDate(file.modifiedAt)}</span></span></button>{!file.isDir && <><Button variant="ghost" size="icon" onClick={() => openFile(file)} aria-label={`Edit ${file.name}`}><FilePenLine /></Button><Button variant="ghost" size="icon" onClick={() => download(file)} aria-label={`Download ${file.name}`}><Download /></Button></>}<Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive" onClick={() => { if (window.confirm(`Delete ${file.name}?`)) void operation(() => removeFile({ data: { sandboxId, path: file.path, recursive: file.isDir } }), `${file.name} deleted`); }} aria-label={`Delete ${file.name}`}><X /></Button></div>)}</div>}
      <div className="border-t border-border px-4 py-2 text-[10px] text-muted-foreground">Transfers up to 5 MB · Actual sandbox filesystem</div>
      {editor && <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/90 p-4 backdrop-blur-sm"><div className="surface-panel flex h-[85vh] w-full max-w-4xl flex-col rounded-2xl"><div className="flex items-center justify-between border-b border-border p-4"><div className="min-w-0"><p className="text-sm font-semibold">Edit file</p><p className="truncate font-mono text-[10px] text-muted-foreground">{editor.path}</p></div><Button variant="ghost" size="icon" onClick={() => setEditor(null)}><X /></Button></div><Textarea value={editor.content} onChange={(event) => setEditor({ ...editor, content: event.target.value })} className="min-h-0 flex-1 resize-none rounded-none border-0 bg-terminal font-mono text-xs leading-6 text-terminal-foreground focus-visible:ring-0" spellCheck={false} /><div className="flex justify-end gap-2 border-t border-border p-4"><Button variant="outline" onClick={() => setEditor(null)}>Cancel</Button><Button disabled={pending} onClick={() => operation(() => writeFile({ data: { sandboxId, path: editor.path, content: editor.content, encoding: "utf8" } }), "File saved").then((saved) => { if (saved) setEditor(null); })}>{pending ? <LoaderCircle className="animate-spin" /> : <Save />}Save changes</Button></div></div></div>}
    </div>
  );
}
