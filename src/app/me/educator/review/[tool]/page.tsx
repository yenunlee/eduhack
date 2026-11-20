import { notFound } from "next/navigation";
import { ReviewPage } from "@/components/reviews/review-page";
import { CATALOG } from "@/lib/catalog";

/** A voice review: an educator reviews a product on its own. Any tool not in the catalogue is a 404. */
export const dynamicParams = false;

export async function generateStaticParams() {
  return CATALOG.map((t) => ({ tool: t.id }));
}

export default async function Page({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  if (!CATALOG.some((t) => t.id === tool)) notFound();
  return <ReviewPage toolId={tool} audience="educator" />;
}
