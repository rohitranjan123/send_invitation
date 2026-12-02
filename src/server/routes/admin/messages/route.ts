import { z } from "zod";
import { readJson, writeJson } from "@/lib/growth/store";
import type { ContactMessage } from "../../contact/route";

/** Contact form messages, newest first. */
export async function GET() {
  return Response.json(readJson<ContactMessage[]>("contact.json", []));
}

/** Mark a message answered (or new again). */
export async function PATCH(request: Request) {
  const parsed = z.object({ id: z.string(), status: z.enum(["new", "answered"]) }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const all = readJson<ContactMessage[]>("contact.json", []);
  const m = all.find((x) => x.id === parsed.data.id);
  if (!m) return Response.json({ error: "Not found" }, { status: 404 });
  m.status = parsed.data.status;
  writeJson("contact.json", all);
  return Response.json({ ok: true });
}
