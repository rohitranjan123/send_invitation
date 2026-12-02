import { NextResponse, type NextRequest } from "next/server";

/**
 * Design art in browsers comes at preview quality (smaller, lighter), so the
 * full-quality originals can't simply be copied from the site. The video and
 * PDF renderers send RENDER_KEY and get the originals.
 */
export function proxy(req: NextRequest) {
  const key = process.env.RENDER_KEY;
  if (!key) return NextResponse.next(); // not configured: serve originals (see .env.example)
  if (req.headers.get("x-render-key") === key) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = `/art-preview${req.nextUrl.pathname.slice("/art".length)}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/art/:path*"] };
