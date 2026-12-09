"use client";

import Link from "next/link";
import { ArrowRight, SearchX } from "lucide-react";
import { useProperties } from "@/hooks/useProperties";
import { PropertyCard, PropertyCardSkeleton } from "@/components/property/PropertyCard";
import { Button, EmptyState, ErrorState } from "@/components/ui";
import type { RentalTerm } from "@/lib/api/schemas";

/**
 * Featured listings on the home page.
 *
 * Client component because it fetches through TanStack Query — which
 * also gives us the loading and error branches the brief asks for
 * without hand-rolling state.
 */
export function FeaturedListings({
  limit = 6,
  term,
  verifiedOnly = true,
}: {
  limit?: number;
  /** Only long-term homes or only shortlets; both when omitted. */
  term?: RentalTerm;
  verifiedOnly?: boolean;
}) {
  const { data, isPending, isError, refetch } = useProperties({
    verifiedOnly: verifiedOnly || undefined,
    pageSize: limit,
    ...(term ? { term } : {}),
  });
  const shortlets = term === "shortlet";
  const browseHref = term ? `/properties?term=${term}` : "/properties";

  if (isError) {
    return (
      <ErrorState
        title="Couldn't load listings"
        description="The listings service didn't respond. This is usually temporary."
        action={
          <Button tone="outline" onClick={() => refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  if (isPending) {
    return (
      <div
        aria-busy="true"
        aria-label="Loading featured listings"
        className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: limit }).map((_, i) => (
          <PropertyCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (data.properties.length === 0) {
    return (
      <EmptyState
        icon={<SearchX className="size-5" />}
        title={shortlets ? "No shortlets listed yet" : "No verified listings yet"}
        description={
          shortlets
            ? "We're onboarding shortlet hosts right now. Check back shortly."
            : "We're onboarding landlords right now. Check back shortly."
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {data.properties.map((property) => (
          <PropertyCard key={property.id} property={property} />
        ))}
      </div>

      <div className="flex justify-center">
        <Link href={browseHref}>
          <Button tone="outline" size="lg">
            Browse all {data.total} {shortlets ? (data.total === 1 ? "shortlet" : "shortlets") : "homes"}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </Link>
      </div>
    </div>
  );
}
