import { createFileRoute } from '@tanstack/react-router';
import { sandboxApi } from '@/lib/cloudnet-api.server';
export const Route = createFileRoute('/api/sandboxes/')({
  server: { handlers: {
    GET: ({ request }) => sandboxApi(request),
    POST: ({ request }) => sandboxApi(request),
  } },
});
