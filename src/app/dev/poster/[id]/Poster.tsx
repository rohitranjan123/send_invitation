"use client";

import dynamic from "next/dynamic";
import { defaultProject } from "@/remotion/build";
import type { Template } from "@/remotion/schema";

const SlideThumb = dynamic(() => import("@/components/editor/SlideThumb"), { ssr: false });

/** Video designs show their names slide; PDF cards their cover page. */
export function Poster({ template, fingerprint }: { template: Template; fingerprint?: string }) {
  const project = defaultProject(template, template.occasions[0]);
  const slide = (template.formats.includes("pdf") ? project.slides[0] : project.slides.find((s) => s.type === "couple")) ?? project.slides[0];
  return (
    <div id="poster" style={{ width: template.width / 2, position: "fixed", top: 0, left: 0 }}>
      {/* Keep the development badge out of the photo. */}
      <style>{"nextjs-portal{display:none!important}"}</style>
      <SlideThumb template={template} project={project} slide={slide} fingerprint={fingerprint} />
    </div>
  );
}
