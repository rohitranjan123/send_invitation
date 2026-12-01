import { Suspense } from "react";
import { PrintSheet } from "./PrintSheet";

async function Sheet({ params }: PageProps<"/print/[id]">) {
  const { id } = await params;
  return <PrintSheet id={id} />;
}

/** Print layout for vector PDFs, opened by the render worker. */
export default function PrintPage(props: PageProps<"/print/[id]">) {
  return (
    <Suspense fallback={null}>
      <Sheet {...props} />
    </Suspense>
  );
}
