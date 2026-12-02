import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { InvitationProps } from "@/remotion/schema";

/**
 * File-based export queue shared with scripts/render-worker.mjs.
 *   .renders/queue/<id>.json   jobs waiting for the worker
 *   .renders/status/<id>.json  progress the worker reports
 *   .renders/<id>.mp4          finished videos
 * Swappable for Redis/BullMQ later without touching the API routes.
 */

export type ExportFormat = "mp4" | "pdf" | "pdf-vector" | "poster";

export type RenderStage = "queued" | "bundling" | "downloading-browser" | "preparing" | "rendering" | "done" | "error";

export type RenderJob = {
  id: string;
  templateId: string;
  stage: RenderStage;
  progress: number;
  error?: string;
  format?: ExportFormat;
  /** Jobs ahead of this one while queued. */
  position?: number;
};

const DIR = path.join(/* turbopackIgnore: true */ process.cwd(), ".renders");
const QUEUE = path.join(DIR, "queue");
const STATUS = path.join(DIR, "status");
const ID = /^[0-9a-f-]{36}$/;

export function outputPath(id: string, format: ExportFormat = "mp4") {
  return path.join(/* turbopackIgnore: true */ DIR, `${id}.${format === "mp4" ? "mp4" : "pdf"}`);
}

/** The worker writes a heartbeat every 2s while it runs. */
export function workerIsRunning(): boolean {
  try {
    const { updatedAt } = JSON.parse(readFileSync(path.join(DIR, "worker.json"), "utf8"));
    return Date.now() - updatedAt < 10_000;
  } catch {
    return false;
  }
}

/** quality "preview": free watermarked files are made smaller (540p video, lighter PDF), so they're poor material for clean-up tools. */
export function enqueueRender(props: InvitationProps, format: ExportFormat = "mp4", opts: { quality?: "preview" | "full" } = {}): RenderJob {
  mkdirSync(QUEUE, { recursive: true });
  const id = randomUUID();
  writeFileSync(path.join(QUEUE, `${id}.json`), JSON.stringify({ props, format, opts }));
  return { id, templateId: props.template.id, stage: "queued", progress: 0, format };
}

export function getJob(id: string): RenderJob | undefined {
  if (!ID.test(id)) return undefined;
  const statusFile = path.join(STATUS, `${id}.json`);
  if (existsSync(statusFile)) {
    try {
      return JSON.parse(readFileSync(statusFile, "utf8")) as RenderJob;
    } catch {
      // mid-write; fall through and report as queued
    }
  }
  const queued = existsSync(QUEUE) ? readdirSync(QUEUE).filter((f) => f.endsWith(".json")) : [];
  const index = queued.indexOf(`${id}.json`);
  if (index === -1 && !existsSync(statusFile)) return undefined;
  return { id, templateId: "", stage: "queued", progress: 0, position: Math.max(0, index) };
}
