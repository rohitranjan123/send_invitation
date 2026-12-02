import { ensureSettings, saveSettings } from "@/lib/settings/store";

/** Every setting, including the admin list. */
export async function GET() {
  return Response.json(ensureSettings());
}

/** Save part of the settings, e.g. { commerce: { freeEdits: 2 } }. Invalid values are refused with the reason. */
export async function PUT(request: Request) {
  const patch = await request.json().catch(() => null);
  if (!patch || typeof patch !== "object") return Response.json({ error: "Invalid request" }, { status: 400 });
  try {
    return Response.json(saveSettings(patch));
  } catch (e) {
    const issue = (e as { issues?: { path: (string | number)[]; message: string }[] }).issues?.[0];
    return Response.json({ error: issue ? `${issue.path.join(" › ")}: ${issue.message}` : String(e) }, { status: 400 });
  }
}
