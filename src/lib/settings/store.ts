import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { applySettings, DEFAULTS, mergeSettings, snapshot, type Settings } from "./live";

/**
 * Saved settings (data/settings.json) over the code's defaults. Read again
 * whenever the file changes, then applied to the live values.
 */
const FILE = path.join(/* turbopackIgnore: true */ process.cwd(), "data/settings.json");
let loadedMtime = -1;

export function ensureSettings(): Settings {
  const mtime = existsSync(FILE) ? statSync(FILE).mtimeMs : 0;
  if (mtime !== loadedMtime) {
    let saved: unknown = {};
    try {
      saved = mtime ? JSON.parse(readFileSync(FILE, "utf8")) : {};
    } catch {
      saved = {};
    }
    try {
      applySettings(mergeSettings(DEFAULTS, saved));
    } catch (e) {
      console.error("[settings] ignoring invalid data/settings.json:", e);
      applySettings(DEFAULTS);
    }
    loadedMtime = mtime;
  }
  return snapshot();
}

/** Save a change (any part of the settings); returns the new settings. */
export function saveSettings(patch: unknown): Settings {
  const current = ensureSettings();
  const next = mergeSettings(current, patch);
  mkdirSync(path.dirname(FILE), { recursive: true });
  // Keep only what differs from the code's defaults, so code updates still flow through.
  writeFileSync(`${FILE}.tmp`, JSON.stringify(next, null, 1));
  renameSync(`${FILE}.tmp`, FILE);
  loadedMtime = -1;
  return ensureSettings();
}

/** Put everything back to the values in the code. */
export function resetSettings(section?: keyof Settings): Settings {
  if (!section) {
    mkdirSync(path.dirname(FILE), { recursive: true });
    writeFileSync(FILE, "{}");
    loadedMtime = -1;
    return ensureSettings();
  }
  return saveSettings({ [section]: DEFAULTS[section] });
}
