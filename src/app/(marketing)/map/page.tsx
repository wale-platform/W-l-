import type { Metadata } from "next";
import { MapSearch } from "@/components/marketing/MapSearch";
import type { RentalTerm } from "@/lib/api/schemas";

export const metadata: Metadata = {
  title: "Find Homes on the Map",
  description:
    "Search WALE homes and shortlets by postcode, postal code, neighbourhood, or city and explore nearby listings on an interactive map.",
};

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ location?: string | string[]; term?: string | string[] }>;
}) {
  const params = await searchParams;
  const termParam = first(params.term);
  const term: RentalTerm | "" =
    termParam === "shortlet" || termParam === "yearly" ? termParam : "";

  return <MapSearch initialLocation={first(params.location)} initialTerm={term} />;
}
