/** `npm run dev`: the Next.js site, the Fastify API and the render worker, side by side. */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";

// Shared by the site and the renderer: lets server-side renders fetch full-quality
// art, while browsers get preview quality (src/proxy.ts).
process.env.RENDER_KEY ??= randomBytes(16).toString("hex");

const procs = [
  spawn("npx", ["next", "dev"], { stdio: "inherit" }),
  spawn("npx", ["tsx", "watch", "--clear-screen=false", "src/server/main.ts"], { stdio: "inherit" }),
  spawn(process.execPath, ["scripts/render-worker.mjs"], { stdio: "inherit" }),
];
const stop = () => procs.forEach((p) => p.kill("SIGINT"));
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
procs.forEach((p) => p.on("exit", (code) => { stop(); process.exitCode = code ?? 0; }));
