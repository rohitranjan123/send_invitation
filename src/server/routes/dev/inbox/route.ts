import { clearDevInbox, devInboxEnabled, readDevInbox } from "@/lib/dev/inbox";

/** Messages the app would have sent (development only). */
export async function GET() {
  if (!devInboxEnabled()) return Response.json({ error: "Not found" }, { status: 404 });
  return Response.json(readDevInbox(), { headers: { "Cache-Control": "no-store" } });
}

export async function DELETE() {
  if (!devInboxEnabled()) return Response.json({ error: "Not found" }, { status: 404 });
  clearDevInbox();
  return Response.json({ ok: true });
}
