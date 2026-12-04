import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  commandSchema,
  createSandboxSchema,
  pathSchema,
  sandboxIdSchema,
  type ProfileRecord,
  type SandboxAction,
  type SandboxRecord,
} from "./cloudnet";
import { assertSandboxQuota } from "./quota";
import {
  createProviderFolder,
  createProviderSandbox,
  deleteProviderFile,
  executeProviderCommand,
  getProviderMetrics,
  getProviderSandbox,
  getProviderTerminalUrl,
  listProviderFiles,
  pollProviderCommand,
  providerSandboxAction,
  readProviderFile,
  writeProviderFile,
} from "./cloudnet-infrastructure.server";

type Client = SupabaseClient<Database>;
type AuthContext = { supabase: Client; userId: string };

function fail(error: unknown): never {
  if (error instanceof Error) throw error;
  throw new Error("CloudNet could not complete the request.");
}

async function activeProfile(context: AuthContext): Promise<ProfileRecord> {
  const { data, error } = await context.supabase.from("profiles").select("*").eq("id", context.userId).single();
  if (error || !data) throw new Error("Your CloudNet profile is unavailable.");
  if (data.suspended_at) throw new Error("Your account is suspended. Contact the CloudNet administrator.");
  return data;
}

async function ownedSandbox(context: AuthContext, sandboxId: string): Promise<SandboxRecord> {
  const { data, error } = await context.supabase
    .from("sandboxes")
    .select("*")
    .eq("id", sandboxId)
    .eq("user_id", context.userId)
    .single();
  if (error || !data) throw new Error("Sandbox not found.");
  return data;
}

async function recordEvent(
  context: AuthContext,
  sandboxId: string | null,
  action: string,
  message: string,
): Promise<void> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("sandbox_events").insert({
    user_id: context.userId,
    sandbox_id: sandboxId,
    action,
    message,
  });
  if (error) console.error("Could not record CloudNet activity", error.message);
}

async function syncSandbox(context: AuthContext, sandbox: SandboxRecord): Promise<SandboxRecord> {
  if (!sandbox.provider_id || sandbox.status === "deleting") return sandbox;
  try {
    const provider = await getProviderSandbox(sandbox.provider_id);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("sandboxes")
      .update({
        status: provider.status,
        cpu: provider.cpu,
        memory_gb: provider.memoryGb,
        disk_gb: provider.diskGb,
        error_message: provider.errorMessage,
      })
      .eq("id", sandbox.id)
      .select("*")
      .single();
    if (!error && data) return data;
  } catch (error) {
    console.error("Sandbox status refresh failed", error);
  }
  return sandbox;
}

async function requireAdmin(context: AuthContext): Promise<void> {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Forbidden: administrator access required.");
}

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as AuthContext;
    const [{ data: profile }, { data: sandboxes, error }, { data: events }, { data: isAdmin }] = await Promise.all([
      ctx.supabase.from("profiles").select("*").eq("id", ctx.userId).single(),
      ctx.supabase.from("sandboxes").select("*").eq("user_id", ctx.userId).order("created_at", { ascending: false }).limit(100),
      ctx.supabase.from("sandbox_events").select("*").eq("user_id", ctx.userId).order("created_at", { ascending: false }).limit(8),
      ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" }),
    ]);
    if (error || !profile) throw new Error("Could not load your CloudNet dashboard.");
    const synced = await Promise.all((sandboxes ?? []).map((sandbox) => syncSandbox(ctx, sandbox)));
    return { profile, sandboxes: synced, events: events ?? [], isAdmin: Boolean(isAdmin) };
  });

export const getSandboxDetail = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ sandboxId: sandboxIdSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const sandbox = await syncSandbox(ctx, await ownedSandbox(ctx, data.sandboxId));
    let metrics = null;
    if (sandbox.provider_id && sandbox.status === "running") {
      try {
        metrics = await getProviderMetrics(sandbox.provider_id);
      } catch {
        metrics = null;
      }
    }
    const { data: events } = await ctx.supabase
      .from("sandbox_events")
      .select("*")
      .eq("sandbox_id", sandbox.id)
      .order("created_at", { ascending: false })
      .limit(20);
    return { sandbox, metrics, events: events ?? [] };
  });

export const createSandbox = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => createSandboxSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const profile = await activeProfile(ctx);
    const { data: existing, error: existingError } = await ctx.supabase
      .from("sandboxes")
      .select("cpu,memory_gb,disk_gb")
      .eq("user_id", ctx.userId)
      .limit(100);
    if (existingError) fail(existingError);
    assertSandboxQuota(profile, existing ?? [], data);

    const { data: local, error } = await ctx.supabase.rpc("reserve_sandbox", {
      _name: data.name.trim(), _image: data.image, _cpu: data.cpu,
      _memory: data.memoryGb, _disk: data.diskGb,
    });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (error || !local) fail(error ?? new Error("Could not reserve sandbox resources."));

    try {
      const provider = await createProviderSandbox(data, local.id, ctx.userId);
      const { data: created, error: updateError } = await supabaseAdmin
        .from("sandboxes")
        .update({
          provider_id: provider.providerId,
          status: provider.status,
          cpu: provider.cpu,
          memory_gb: provider.memoryGb,
          disk_gb: provider.diskGb,
          created_at: provider.createdAt ?? local.created_at,
          last_started_at: new Date().toISOString(),
        })
        .eq("id", local.id)
        .select("*")
        .single();
      if (updateError || !created) fail(updateError ?? new Error("Could not save sandbox status."));
      await recordEvent(ctx, local.id, "ready", `${local.name} is running and ready to use`);
      return created;
    } catch (error) {
      await supabaseAdmin.from("sandboxes").update({ status: "error", error_message: "Sandbox creation failed. Delete this record and try again." }).eq("id", local.id);
      await recordEvent(ctx, local.id, "error", `${local.name} could not be created`);
      fail(error);
    }
  });

export const sandboxAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ sandboxId: sandboxIdSchema, action: z.enum(["start", "stop", "restart", "delete"]) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    const action = data.action as SandboxAction;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (!sandbox.provider_id) {
      if (action !== "delete") throw new Error("This sandbox has no active infrastructure. Delete it and create a new one.");
      await supabaseAdmin.from("sandboxes").delete().eq("id", sandbox.id);
      await recordEvent(ctx, null, "deleted", `${sandbox.name} was deleted`);
      return { deleted: true, sandbox: null };
    }
    const transitional = action === "delete" ? "deleting" : action === "stop" ? "stopping" : action === "restart" ? "restarting" : "starting";
    await supabaseAdmin.from("sandboxes").update({ status: transitional, error_message: null }).eq("id", sandbox.id);
    try {
      const provider = await providerSandboxAction(sandbox.provider_id, action);
      if (action === "delete") {
        const { error } = await supabaseAdmin.from("sandboxes").delete().eq("id", sandbox.id);
        if (error) fail(error);
        await recordEvent(ctx, null, "deleted", `${sandbox.name} was deleted`);
        return { deleted: true, sandbox: null };
      }
      if (!provider) throw new Error("The sandbox state could not be confirmed.");
      const { data: updated, error } = await supabaseAdmin
        .from("sandboxes")
        .update({
          status: provider.status,
          error_message: provider.errorMessage,
          last_started_at: action === "start" || action === "restart" ? new Date().toISOString() : sandbox.last_started_at,
        })
        .eq("id", sandbox.id)
        .select("*")
        .single();
      if (error) fail(error);
      await recordEvent(ctx, sandbox.id, action, `${sandbox.name}: ${action} completed`);
      return { deleted: false, sandbox: updated };
    } catch (error) {
      await supabaseAdmin.from("sandboxes").update({ status: "error", error_message: "The last infrastructure operation failed." }).eq("id", sandbox.id);
      fail(error);
    }
  });

export const getTerminalUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ sandboxId: sandboxIdSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    if (!sandbox.provider_id) throw new Error("Sandbox infrastructure is unavailable.");
    return getProviderTerminalUrl(sandbox.provider_id);
  });

export const executeCommand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => commandSchema.parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    if (!sandbox.provider_id) throw new Error("Sandbox infrastructure is unavailable.");
    return executeProviderCommand(sandbox.provider_id, sandbox.id, data.command);
  });

export const pollCommand = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ sandboxId: sandboxIdSchema, sessionId: z.string().max(100), commandId: z.string().max(100) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    if (!sandbox.provider_id) throw new Error("Sandbox infrastructure is unavailable.");
    return pollProviderCommand(sandbox.provider_id, data.sessionId, data.commandId);
  });

export const listFiles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ sandboxId: sandboxIdSchema, path: pathSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    if (!sandbox.provider_id) throw new Error("Sandbox infrastructure is unavailable.");
    return listProviderFiles(sandbox.provider_id, data.path);
  });

export const makeFolder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ sandboxId: sandboxIdSchema, path: pathSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    if (!sandbox.provider_id) throw new Error("Sandbox infrastructure is unavailable.");
    await createProviderFolder(sandbox.provider_id, data.path);
    await recordEvent(ctx, sandbox.id, "folder", `Created folder ${data.path}`);
    return { success: true };
  });

export const removeFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ sandboxId: sandboxIdSchema, path: pathSchema, recursive: z.boolean() }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    if (!sandbox.provider_id) throw new Error("Sandbox infrastructure is unavailable.");
    await deleteProviderFile(sandbox.provider_id, data.path, data.recursive);
    await recordEvent(ctx, sandbox.id, "delete_file", `Deleted ${data.path}`);
    return { success: true };
  });

export const readFile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.object({ sandboxId: sandboxIdSchema, path: pathSchema }).parse(data))
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    if (!sandbox.provider_id) throw new Error("Sandbox infrastructure is unavailable.");
    const content = await readProviderFile(sandbox.provider_id, data.path);
    return { path: data.path, content: content.toString("utf8"), base64: content.toString("base64") };
  });

export const writeFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ sandboxId: sandboxIdSchema, path: pathSchema, content: z.string().max(5 * 1024 * 1024), encoding: z.enum(["utf8", "base64"]) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await activeProfile(ctx);
    const sandbox = await ownedSandbox(ctx, data.sandboxId);
    if (!sandbox.provider_id) throw new Error("Sandbox infrastructure is unavailable.");
    const content = Buffer.from(data.content, data.encoding === "base64" ? "base64" : "utf8");
    if (content.byteLength > 5 * 1024 * 1024) throw new Error("Files must be 5 MB or smaller.");
    await writeProviderFile(sandbox.provider_id, data.path, content);
    await recordEvent(ctx, sandbox.id, "write_file", `Saved ${data.path}`);
    return { success: true };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ displayName: z.string().trim().min(1).max(60), avatarUrl: z.union([z.string().url().max(1000), z.literal("")]) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    const { data: profile, error } = await ctx.supabase
      .from("profiles")
      .update({ display_name: data.displayName, avatar_url: data.avatarUrl || null })
      .eq("id", ctx.userId)
      .select("*")
      .single();
    if (error || !profile) fail(error ?? new Error("Profile not found."));
    return profile;
  });

export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const ctx = context as AuthContext;
    await requireAdmin(ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profiles, error: profileError }, { data: sandboxes, error: sandboxError }, { data: events }, authUsers] = await Promise.all([
      supabaseAdmin.from("profiles").select("*").order("created_at", { ascending: false }).limit(1000),
      supabaseAdmin.from("sandboxes").select("*").order("created_at", { ascending: false }).limit(1000),
      supabaseAdmin.from("sandbox_events").select("*").order("created_at", { ascending: false }).limit(20),
      supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);
    if (profileError || sandboxError || authUsers.error) throw new Error("Could not load administrator data.");
    const emails = new Map(authUsers.data.users.map((user) => [user.id, user.email ?? "No email"]));
    return {
      users: (profiles ?? []).map((profile) => ({ ...profile, email: emails.get(profile.id) ?? "Unavailable" })),
      sandboxes: sandboxes ?? [],
      events: events ?? [],
    };
  });

export const adminUpdateUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({
      userId: z.string().uuid(),
      suspended: z.boolean(),
      maxSandboxes: z.number().int().min(1).max(20),
      maxCpu: z.number().int().min(1).max(40),
      maxMemoryGb: z.number().int().min(1).max(80),
      maxStorageGb: z.number().int().min(5).max(200),
      maxCreatesPerHour: z.number().int().min(1).max(30),
    }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requireAdmin(ctx);
    if (data.userId === ctx.userId && data.suspended) throw new Error("You cannot suspend your own administrator account.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("profiles").update({
      suspended_at: data.suspended ? new Date().toISOString() : null,
      max_sandboxes: data.maxSandboxes,
      max_cpu: data.maxCpu,
      max_memory_gb: data.maxMemoryGb,
      max_storage_gb: data.maxStorageGb,
      max_creates_per_hour: data.maxCreatesPerHour,
    }).eq("id", data.userId);
    if (error) fail(error);
    return { success: true };
  });

export const adminSandboxAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({ sandboxId: sandboxIdSchema, action: z.enum(["stop", "restart", "delete"]) }).parse(data),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as AuthContext;
    await requireAdmin(ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: sandbox, error } = await supabaseAdmin.from("sandboxes").select("*").eq("id", data.sandboxId).single();
    if (error || !sandbox) throw new Error("Sandbox not found.");
    if (!sandbox.provider_id) {
      if (data.action === "delete") await supabaseAdmin.from("sandboxes").delete().eq("id", sandbox.id);
      return { success: true };
    }
    const provider = await providerSandboxAction(sandbox.provider_id, data.action);
    if (data.action === "delete") {
      await supabaseAdmin.from("sandboxes").delete().eq("id", sandbox.id);
    } else {
      await supabaseAdmin.from("sandboxes").update({ status: provider?.status ?? "error", error_message: provider?.errorMessage ?? null }).eq("id", sandbox.id);
    }
    await supabaseAdmin.from("sandbox_events").insert({ user_id: sandbox.user_id, sandbox_id: data.action === "delete" ? null : sandbox.id, action: `admin_${data.action}`, message: `Administrator completed ${data.action} on ${sandbox.name}` });
    return { success: true };
  });
