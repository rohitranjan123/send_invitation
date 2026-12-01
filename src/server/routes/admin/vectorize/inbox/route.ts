import { listInbox } from "@/lib/vectorize/inbox";

/** Images waiting in art-inbox/. Local tool: add a login before launch. */
export async function GET() {
  return Response.json(listInbox(), { headers: { "Cache-Control": "no-store" } });
}
