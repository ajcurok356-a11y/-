import React from "react";
import { getBootstrapPayload } from "@/lib/bootstrap-data";
import { TilOyunApp } from "@/components/TilOyunApp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await getBootstrapPayload();
  return <TilOyunApp initialData={initialData} />;
}
