import { ToolProfile } from "@/components/report";
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <ToolProfile slug={(await params).slug} />;
}
