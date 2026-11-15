import { ReviewPage } from "@/components/operations";
export const metadata = { title: "Assigned reviews" };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ report?: string }>;
}) {
  return <ReviewPage initialId={(await searchParams).report ?? ""} />;
}
