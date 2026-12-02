"use client";

import { useEffect, useState } from "react";
import { LiveInvite } from "@/components/invite/LiveInvite";
import { defaultProject } from "@/remotion/build";
import type { MusicSettings, Template } from "@/remotion/schema";
import { projectSchema, type Project } from "@/remotion/slides";

/**
 * Reads the website draft the editor autosaves, and follows it live: the
 * editor's preview pane embeds this page, and each autosave updates it.
 */
export function SitePreview({ template, friendDiscount }: { template: Template; friendDiscount: number }) {
  const key = `invite-draft:${template.id}:website`;
  const [project, setProject] = useState<Project | null>(null);
  const [music, setMusic] = useState<MusicSettings | null>(null);

  useEffect(() => {
    // ?sample=1 (the catalogue's preview) shows the design with sample details, not this browser's draft.
    const sample = new URLSearchParams(window.location.search).get("sample") === "1";
    const load = () => {
      if (sample) return setProject(defaultProject(template));
      try {
        const parsed = projectSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? "null"));
        setProject(parsed.success ? parsed.data : defaultProject(template));
        const m = JSON.parse(localStorage.getItem(`${key}:music`) ?? "null");
        setMusic(m && typeof m.src === "string" ? m : null);
      } catch {
        setProject(defaultProject(template));
      }
    };
    load();
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === `${key}:music`) load();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key, template]);

  if (!project) return <div className="min-h-screen bg-[#fbf7f1]" />;
  return (
    <LiveInvite
      slug="preview"
      template={template}
      project={project}
      music={music}
      updates={[]}
      rsvpOpen
      guest=""
      refCode=""
      friendDiscount={friendDiscount}
      mapQr
      preview
    />
  );
}
