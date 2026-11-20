"use client";

import { ReviewFlow } from "./review-flow";
import { toolById, type Audience } from "@/lib/reviews";

/** Resolves the tool on the client, from its id in the URL. */
export function ReviewPage({ toolId, audience }: { toolId: string; audience: Audience }) {
  const tool = toolById(toolId);
  if (!tool) return null;
  return <ReviewFlow tool={tool} audience={audience} back={audience === "classroom" ? "/me" : "/me/educator"} />;
}
