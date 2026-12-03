import { createSandbox, executeCommand, getDashboard, getSandboxDetail, listFiles, sandboxAction } from './cloudnet.functions';
import { createSandboxSchema, commandSchema, pathSchema, sandboxIdSchema, userFacingError } from './cloudnet';

export async function sandboxApi(request: Request, path = ''): Promise<Response> {
  if (!request.headers.get('authorization')?.startsWith('Bearer ')) return Response.json({ error: 'Sign in to access CloudNet sandboxes.' }, { status: 401 });
  try {
    const [rawId, operation] = path.split('/').filter(Boolean);
    if (!rawId) {
      if (request.method === 'GET') return Response.json((await getDashboard()).sandboxes);
      if (request.method === 'POST') return Response.json(await createSandbox({ data: createSandboxSchema.parse(await request.json()) }), { status: 201 });
    } else {
      const sandboxId = sandboxIdSchema.parse(rawId);
      if (request.method === 'GET' && !operation) return Response.json(await getSandboxDetail({ data: { sandboxId } }));
      if (request.method === 'DELETE' && !operation) return Response.json(await sandboxAction({ data: { sandboxId, action: 'delete' } }));
      if (request.method === 'POST' && (operation === 'start' || operation === 'stop' || operation === 'restart')) return Response.json(await sandboxAction({ data: { sandboxId, action: operation } }));
      if (request.method === 'POST' && operation === 'execute') {
        const input = commandSchema.omit({ sandboxId: true }).parse(await request.json());
        return Response.json(await executeCommand({ data: { sandboxId, command: input.command } }));
      }
      if (request.method === 'GET' && operation === 'files') {
        const filePath = pathSchema.parse(new URL(request.url).searchParams.get('path') ?? '.');
        return Response.json(await listFiles({ data: { sandboxId, path: filePath } }));
      }
    }
    return Response.json({ error: 'Unsupported sandbox operation.' }, { status: 405 });
  } catch (error) {
    return Response.json({ error: userFacingError(error) }, { status: 400 });
  }
}
