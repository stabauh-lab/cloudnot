import { Daytona, type Sandbox } from "@daytonaio/sdk";
import type {
  CommandResult,
  CommandStart,
  CreateSandboxInput,
  SandboxAction,
  SandboxFile,
  SandboxMetrics,
} from "./cloudnet";

function client(): Daytona {
  const apiKey = process.env["DAYTONA_API_KEY"];
  if (!apiKey) throw new Error("CloudNet infrastructure is not connected yet.");
  return new Daytona({ apiKey, otelEnabled: false, requestTimeoutMs: 60_000, useDeprecatedPolling: true });
}

function providerStatus(state: Sandbox["state"]): string {
  switch (state) {
    case "started":
      return "running";
    case "stopped":
    case "paused":
    case "archived":
      return "stopped";
    case "starting":
    case "restoring":
    case "resuming":
      return "starting";
    case "stopping":
    case "pausing":
    case "archiving":
      return "stopping";
    case "destroying":
      return "deleting";
    case "error":
    case "build_failed":
    case "destroyed":
    case "unknown":
      return "error";
    default:
      return "creating";
  }
}

export type ProviderSnapshot = {
  providerId: string;
  name: string;
  status: string;
  cpu: number;
  memoryGb: number;
  diskGb: number;
  createdAt: string | null;
  errorMessage: string | null;
};

function snapshot(sandbox: Sandbox): ProviderSnapshot {
  return {
    providerId: sandbox.id,
    name: sandbox.name,
    status: providerStatus(sandbox.state),
    cpu: sandbox.cpu,
    memoryGb: sandbox.memory,
    diskGb: sandbox.disk,
    createdAt: sandbox.createdAt ?? null,
    errorMessage: sandbox.errorReason ? "The infrastructure reported an error." : null,
  };
}

async function guard<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    console.error("CloudNet infrastructure operation failed");
    if (error instanceof Error && /not connected yet/.test(error.message)) throw error;
    throw new Error("CloudNet could not reach this sandbox. Check its state and try again.");
  }
}

export async function createProviderSandbox(
  input: CreateSandboxInput,
  localId: string,
  userId: string,
): Promise<ProviderSnapshot> {
  return guard(async () => {
    const sandbox = await client().create(
      {
        name: `cloudnet-${localId}`,
        image: input.image,
        resources: { cpu: input.cpu, memory: input.memoryGb, disk: input.diskGb },
        labels: { cloudnet: "true", cloudnet_owner: userId, cloudnet_id: localId },
        public: false,
        autoStopInterval: 60,
        autoArchiveInterval: 60,
        autoDeleteInterval: -1,
      },
      { timeout: 90 },
    );
    return snapshot(sandbox);
  });
}

export async function getProviderSandbox(providerId: string): Promise<ProviderSnapshot> {
  return guard(async () => snapshot(await client().get(providerId)));
}

export async function getProviderTerminalUrl(providerId: string): Promise<{ url: string; expiresAt: number }> {
  return guard(async () => {
    const sandbox = await providerForRunningSandbox(providerId);
    const expiresInSeconds = 3600;
    const signed = await sandbox.getSignedPreviewUrl(22222, expiresInSeconds);
    return { url: signed.url, expiresAt: Date.now() + expiresInSeconds * 1000 };
  });
}

export async function providerSandboxAction(providerId: string, action: SandboxAction): Promise<ProviderSnapshot | null> {
  return guard(async () => {
    const daytona = client();
    const sandbox = await daytona.get(providerId);
    if (action === "start") await sandbox.start(60);
    if (action === "stop") await sandbox.stop(60);
    if (action === "restart") {
      await sandbox.stop(60);
      await sandbox.start(60);
    }
    if (action === "delete") {
      await daytona.delete(sandbox, 60, true);
      return null;
    }
    return snapshot(await daytona.get(providerId));
  });
}

async function providerForRunningSandbox(providerId: string): Promise<Sandbox> {
  const sandbox = await client().get(providerId);
  if (sandbox.state !== "started") throw new Error("Start the sandbox before using this feature.");
  return sandbox;
}

export async function executeProviderCommand(providerId: string, localId: string, command: string): Promise<CommandStart> {
  return guard(async () => {
    const sandbox = await providerForRunningSandbox(providerId);
    const sessionId = `cloudnet-${localId}`;
    try {
      await sandbox.process.getSession(sessionId);
    } catch {
      await sandbox.process.createSession(sessionId);
    }
    const result = await sandbox.process.executeSessionCommand(
      sessionId,
      { command, runAsync: true, suppressInputEcho: true },
      30,
    );
    if (!result.cmdId) throw new Error("The command did not start.");
    return { commandId: result.cmdId, sessionId };
  });
}

export async function pollProviderCommand(
  providerId: string,
  sessionId: string,
  commandId: string,
): Promise<CommandResult> {
  return guard(async () => {
    const sandbox = await providerForRunningSandbox(providerId);
    const [logs, command] = await Promise.all([
      sandbox.process.getSessionCommandLogs(sessionId, commandId),
      sandbox.process.getSessionCommand(sessionId, commandId),
    ]);
    return {
      commandId,
      output: logs.output ?? [logs.stdout, logs.stderr].filter(Boolean).join(""),
      running: command.exitCode === undefined || command.exitCode === null,
      exitCode: command.exitCode ?? null,
    };
  });
}

export async function getProviderMetrics(providerId: string): Promise<SandboxMetrics | null> {
  return guard(async () => {
    const sandbox = await providerForRunningSandbox(providerId);
    const metrics = await sandbox.getMetricsLatest();
    return {
      cpuUsedPct: metrics.cpuUsedPct,
      cpuCount: metrics.cpuCount,
      memUsed: metrics.memUsed,
      memTotal: metrics.memTotal,
      diskUsed: metrics.diskUsed,
      diskTotal: metrics.diskTotal,
      timestamp: metrics.timestamp.toISOString(),
    };
  });
}

export async function listProviderFiles(providerId: string, path: string): Promise<SandboxFile[]> {
  return guard(async () => {
    const sandbox = await providerForRunningSandbox(providerId);
    const files = await sandbox.fs.listFiles(path);
    return files.map((file) => ({
      name: file.name,
      path: file.path ?? `${path.replace(/\/$/, "")}/${file.name}`,
      isDir: file.isDir,
      size: file.size,
      modifiedAt: file.modifiedAt || file.modTime,
      permissions: file.permissions,
    }));
  });
}

export async function createProviderFolder(providerId: string, path: string): Promise<void> {
  return guard(async () => (await providerForRunningSandbox(providerId)).fs.createFolder(path, "755"));
}

export async function deleteProviderFile(providerId: string, path: string, recursive: boolean): Promise<void> {
  return guard(async () => (await providerForRunningSandbox(providerId)).fs.deleteFile(path, recursive));
}

export async function readProviderFile(providerId: string, path: string, maxBytes = 5 * 1024 * 1024): Promise<Buffer> {
  return guard(async () => {
    const sandbox = await providerForRunningSandbox(providerId);
    const details = await sandbox.fs.getFileDetails(path);
    if (details.isDir) throw new Error("Choose a file, not a folder.");
    if (details.size > maxBytes) throw new Error("This file is larger than the 5 MB transfer limit.");
    return sandbox.fs.downloadFile(path, 60);
  });
}

export async function writeProviderFile(providerId: string, path: string, content: Buffer): Promise<void> {
  return guard(async () => (await providerForRunningSandbox(providerId)).fs.uploadFile(content, path, 60));
}
