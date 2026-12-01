import { existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/** Images dropped into art-inbox/ (for example Gemini art), for the converter. */
export const INBOX = path.join(/* turbopackIgnore: true */ process.cwd(), "art-inbox");
const IMAGE = /\.(png|jpe?g|webp)$/i;

export function listInbox(): { path: string; bytes: number; modified: number }[] {
  if (!existsSync(INBOX)) return [];
  const out: { path: string; bytes: number; modified: number }[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) walk(full);
      else if (IMAGE.test(name)) out.push({ path: path.relative(INBOX, full), bytes: st.size, modified: st.mtimeMs });
    }
  };
  walk(INBOX);
  return out.sort((a, b) => a.path.localeCompare(b.path));
}

/** Resolve an inbox path safely (no escaping the folder). */
export function inboxFile(rel: string): string | null {
  const full = path.resolve(INBOX, rel);
  if (!full.startsWith(INBOX + path.sep) || !IMAGE.test(full) || !existsSync(full)) return null;
  return full;
}
