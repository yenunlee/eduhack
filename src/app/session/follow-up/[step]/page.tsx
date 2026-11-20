import { notFound } from "next/navigation";
import { DialogueStep } from "@/components/session/steps";
import { MAX_FOLLOW_UPS } from "@/lib/flow";

/** /session/follow-up/1 … : talking it through after the evaluation, one round each. */
export const dynamicParams = false;

export async function generateStaticParams() {
  return Array.from({ length: MAX_FOLLOW_UPS }, (_, i) => ({ step: String(i + 1) }));
}

export default async function FollowUpPage({ params }: { params: Promise<{ step: string }> }) {
  const n = Number((await params).step);
  if (!Number.isInteger(n) || n < 1 || n > MAX_FOLLOW_UPS) notFound();
  return <DialogueStep phase="follow-up" index={n - 1} />;
}
