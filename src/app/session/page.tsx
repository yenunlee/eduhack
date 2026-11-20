import { redirect } from "next/navigation";
import { SESSION_START } from "@/lib/flow";

/** /session opens at the first question, keeping any testing hooks (?demo, ?fixture=…). */
export default async function SessionIndex({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) {
    for (const one of Array.isArray(v) ? v : [v ?? ""]) q.append(k, one);
  }
  const query = q.toString().replace(/=(?=&|$)/g, "");
  redirect(query ? `${SESSION_START}?${query}` : SESSION_START);
}
