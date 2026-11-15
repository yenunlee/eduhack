import { connection } from "next/server";
import { Catalog } from "@/components/catalog";
export default async function Tools() {
  await connection();
  return <Catalog />;
}
