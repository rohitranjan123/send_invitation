/** `npm run dev`: the Next.js site, the Fastify API and the render worker, side by side. */
import { spawn } from "node:child_process";

const procs = [
  spawn("npx", ["next", "dev"], { stdio: "inherit" }),
  spawn("npx", ["tsx", "watch", "--clear-screen=false", "src/server/main.ts"], { stdio: "inherit" }),
  spawn(process.execPath, ["scripts/render-worker.mjs"], { stdio: "inherit" }),
];
const stop = () => procs.forEach((p) => p.kill("SIGINT"));
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
procs.forEach((p) => p.on("exit", (code) => { stop(); process.exitCode = code ?? 0; }));
