import { notFound } from "next/navigation";
import { Suspense } from "react";
import { resolveTemplateProps } from "@/lib/props/resolve";
import { getTemplate } from "@/lib/templates/registry";
import { Poster } from "./Poster";

/** One design's poster at full size, for `npm run thumbs` to photograph. Development only. */
async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { id } = await params;
  const t = getTemplate(id);
  if (!t) notFound();
  return <Poster template={resolveTemplateProps(t)} />;
}

export default function PosterPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={null}>
      <Page params={params} />
    </Suspense>
  );
}
