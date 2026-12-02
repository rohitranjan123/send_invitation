import { notFound } from "next/navigation";
import { Suspense } from "react";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { getTemplate } from "@/lib/templates/registry";
import { Poster } from "./Poster";

/** One design's poster at full size, for `npm run thumbs` to photograph. Development only. */
async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { id } = await params;
  const t = getTemplate(id);
  if (!t) notFound();
  const fp = (await searchParams).fp;
  return <Poster template={resolveTemplateProps(t)} fingerprint={fp} />;
}

export default function PosterPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  return (
    <Suspense fallback={null}>
      <Page params={params} searchParams={searchParams} />
    </Suspense>
  );
}
