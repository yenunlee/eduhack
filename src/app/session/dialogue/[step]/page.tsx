import { notFound } from "next/navigation";
import { DialogueStep } from "@/components/session/steps";
import { MAX_DIALOGUE_TURNS } from "@/lib/flow";

/** /session/dialogue/1 … /20: adaptive turns. Any other number is a 404. */
export const dynamicParams = false;

export async function generateStaticParams() {
  return Array.from({ length: MAX_DIALOGUE_TURNS }, (_, i) => ({ step: String(i + 1) }));
}

export default async function DialoguePage({ params }: { params: Promise<{ step: string }> }) {
  const n = Number((await params).step);
  if (!Number.isInteger(n) || n < 1 || n > MAX_DIALOGUE_TURNS) notFound();
  return <DialogueStep phase="dialogue" index={n - 1} />;
}
