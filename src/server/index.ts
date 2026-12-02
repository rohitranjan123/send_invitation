/**
 * Invite Studio API: a Fastify server that owns every /api route.
 *
 *   npm run api        (or `npm run dev`, which starts the site, API and worker)
 *
 * Routes live in src/server/routes as one file per path, written against the
 * web-standard Request and Response (so they are easy to test and to move).
 * This file finds them, registers each with Fastify, and adds the shared
 * pieces: security headers, rate limits, cookies, body limits and logging.
 * The Next.js site forwards /api/* here, so the browser sees one origin.
 */
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { pathToFileURL } from "node:url";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import Fastify, { LogController, type FastifyReply, type FastifyRequest } from "fastify";
import { parseCookies, requestContext } from "./context";
import { ensureSettings } from "@/lib/settings/store";
import { adminFromCookieHeader } from "@/lib/admin/auth";

const PORT = Number(process.env.API_PORT ?? 4000);
const HOST = process.env.API_HOST ?? "127.0.0.1";
const ROUTES = path.join(/* turbopackIgnore: true */ process.cwd(), "src/server/routes");
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

type Handler = (req: Request, ctx: RouteCtx) => Promise<Response> | Response;

/** Tighter limits for routes that cost money or invite abuse (requests per minute per IP). */
const LIMITS: Record<string, number> = {
  "/api/auth/code": 6,
  "/api/auth/verify": 20,
  "/api/auth/password": 20,
  "/api/photos": 60,
  "/api/render": 20,
  "/api/checkout": 30,
  "/api/done-for-you": 10,
  "/api/invites/:slug/rsvp": 20,
  "/api/invites/:slug/album": 60,
  // Whole designs: enough to browse and edit, too few to copy the catalogue.
  "/api/templates/:id": 40,
  "/api/templates": 30,
  "/api/contact": 5,
};

/** "invites/[slug]/rsvp/route.ts" → "/api/invites/:slug/rsvp"; "[...file]" → "*". */
function toUrl(rel: string) {
  const parts = rel.replace(/\/?route\.ts$/, "").split("/").filter(Boolean);
  return (
    "/api/" +
    parts
      .map((p) => {
        if (/^\[\.\.\.\w+\]$/.test(p)) return "*";
        const m = /^\[(\w+)\]$/.exec(p);
        return m ? `:${m[1]}` : p;
      })
      .join("/")
  );
}

function findRoutes(dir: string, base = ""): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    const rel = base ? `${base}/${name}` : name;
    if (statSync(full).isDirectory()) out.push(...findRoutes(full, rel));
    else if (name === "route.ts") out.push(rel);
  }
  return out;
}

/** The catch-all segment's name in a route file path, e.g. "file" for [...file]. */
const catchAllName = (rel: string) => /\[\.\.\.(\w+)\]/.exec(rel)?.[1];

/** Turn the Fastify request into a web Request, run the handler, and send its Response. */
async function run(handler: Handler, rel: string, req: FastifyRequest, reply: FastifyReply) {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    headers.set(k, Array.isArray(v) ? v.join(", ") : v);
  }
  const host = req.headers["x-forwarded-host"] ?? req.headers.host ?? `${HOST}:${PORT}`;
  const proto = req.headers["x-forwarded-proto"] ?? "http";
  const body = req.method === "GET" || req.method === "HEAD" ? undefined : (req.body as Buffer | undefined);
  const webReq = new Request(`${proto}://${host}${req.url}`, { method: req.method, headers, body: body?.length ? new Uint8Array(body) : undefined });

  const raw = { ...(req.params as Record<string, string>) };
  const params: Record<string, unknown> = { ...raw };
  const rest = catchAllName(rel);
  if (rest) {
    params[rest] = (raw["*"] ?? "").split("/").filter(Boolean);
    delete params["*"];
  }

  const state = { cookies: parseCookies(req.headers.cookie), setCookies: [] as string[] };
  const res = await requestContext.run(state, () => handler(webReq, { params: Promise.resolve(params) }));

  reply.code(res.status);
  res.headers.forEach((value, key) => {
    if (key !== "set-cookie" && key !== "content-length") reply.header(key, value);
  });
  const setCookies = [...res.headers.getSetCookie(), ...state.setCookies];
  if (setCookies.length) reply.header("set-cookie", setCookies);
  if (!res.body) return reply.send();
  // Stream large bodies (videos, PDFs) instead of holding them in memory.
  return reply.send(Readable.fromWeb(res.body as import("node:stream/web").ReadableStream));
}

export async function buildServer() {
  const dev = process.env.NODE_ENV !== "production";
  const app = Fastify({
    logger: { level: process.env.LOG_LEVEL ?? "info", redact: ["req.headers.cookie", "req.headers.authorization"] },
    // Development: one short line per request (below). Production: Fastify's full JSON logs.
    logController: new LogController({ disableRequestLogging: dev }),
    bodyLimit: 25 * 1024 * 1024, // photos and music uploads
    trustProxy: true, // behind Next.js locally, Cloudflare in production
  });

  // Routes read their own bodies (JSON or form data), so keep every body as raw bytes.
  app.removeAllContentTypeParsers();
  app.addContentTypeParser("*", { parseAs: "buffer" }, (_req, body, done) => done(null, body));

  await app.register(helmet, { contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: "same-site" } });
  await app.register(rateLimit, {
    global: true,
    max: (req, key) => {
      void key;
      const url = req.routeOptions.url ?? "";
      // Local development shares one address for every test, so allow more there.
      const scale = process.env.NODE_ENV === "production" ? 1 : 20;
      return (LIMITS[url] ?? 300) * scale;
    },
    errorResponseBuilder: (_req, ctx) => ({ statusCode: 429, error: `Too many attempts. Please wait ${Math.ceil(ctx.ttl / 1000)} seconds and try again.` }),
    timeWindow: "1 minute",
    keyGenerator: (req) => (req.headers["cf-connecting-ip"] as string) ?? req.ip,
  });

  if (dev) {
    app.addHook("onResponse", async (req, reply) => {
      if (req.url === "/api/track") return; // analytics pings would drown out everything else
      const ms = reply.elapsedTime.toFixed(0).padStart(4);
      const mark = reply.statusCode >= 500 ? "✗" : reply.statusCode >= 400 ? "!" : " ";
      console.log(`${mark} ${reply.statusCode} ${ms}ms  ${req.method.padEnd(6)} ${req.url.split("?")[0]}`);
    });
    // Request logging is off in development, so print errors ourselves.
    app.addHook("onError", async (req, _reply, error) => {
      console.error(`✗ ${req.method} ${req.url.split("?")[0]}\n`, error);
    });
  }

  // Control-panel settings: re-read when the file changes, before any route uses prices or content.
  app.addHook("onRequest", async (req, reply) => {
    ensureSettings();
    // The control panel's API is for admins only.
    if (req.url.startsWith("/api/admin/") && !adminFromCookieHeader(req.headers.cookie)) {
      return reply.code(403).send({ error: "Admins only. Sign in with an admin account." });
    }
  });

  app.get("/api/health", async () => ({ ok: true, uptime: Math.round(process.uptime()) }));

  const files = findRoutes(ROUTES);
  for (const rel of files) {
    const mod = (await import(pathToFileURL(path.join(ROUTES, rel)).href)) as Partial<Record<(typeof METHODS)[number], Handler>>;
    const url = toUrl(rel);
    for (const method of METHODS) {
      const handler = mod[method];
      if (!handler) continue;
      app.route({ method, url, handler: (req, reply) => run(handler, rel, req, reply) });
    }
  }
  app.log.info(`${files.length} route files loaded`);
  return app;
}
