import { createFileRoute } from '@tanstack/react-router';
import { sandboxApi } from '@/lib/cloudnet-api.server';
export const Route = createFileRoute('/api/sandboxes/$')({
  server: { handlers: {
    GET: ({ request, params }) => sandboxApi(request, params._splat),
    POST: ({ request, params }) => sandboxApi(request, params._splat),
    DELETE: ({ request, params }) => sandboxApi(request, params._splat),
  } },
});
