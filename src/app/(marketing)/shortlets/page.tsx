import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  GraduationCap,
  Home,
  KeyRound,
  MessagesSquare,
  Moon,
  ShieldCheck,
  Users,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui";
import { FeaturedListings } from "@/components/marketing/FeaturedListings";

export const metadata: Metadata = {
  title: "Reliable Shortlets",
  description:
    "Book reliable, verified shortlet apartments near Nigerian universities and cities. Furnished stays by the night with honest prices, named hosts and no hidden charges.",
};

const promises = [
  {
    icon: BadgeCheck,
    title: "Verified hosts and homes",
    body: "Shortlets with the WALE badge have been visited by our team. The address, host and photos are confirmed — what you see is where you stay.",
  },
  {
    icon: Zap,
    title: "Clear about what's included",
    body: "Backup power, Wi-Fi, air conditioning, kitchen, security — each listing spells it out so there are no surprises at check-in.",
  },
  {
    icon: ShieldCheck,
    title: "Honest nightly prices",
    body: "The price per night on the listing is the price the host agreed to honour. If anyone asks for more, report it and we act.",
  },
  {
    icon: MessagesSquare,
    title: "A named person behind every stay",
    body: "You deal directly with the landlord or agent hosting the shortlet, with their contact details on the listing.",
  },
];

const occasions = [
  { icon: GraduationCap, title: "Exams and resumption", body: "A quiet, powered place close to campus while you settle in or write exams." },
  { icon: Users, title: "Visiting family", body: "Parents and guests coming for matriculation, convocation or a weekend visit." },
  { icon: CalendarDays, title: "Between leases", body: "A few nights or weeks while your new apartment gets ready." },
  { icon: Home, title: "Work and travel", body: "Interviews, IT placements, conferences or a short city break." },
];

const steps = [
  { title: "Find a shortlet", body: "Filter by city, university, apartment type and nightly budget." },
  { title: "Check the details", body: "Photos, amenities, nightly price and the named host — all up front." },
  { title: "Confirm with the host", body: "Request a viewing or contact the host to agree dates, caution fee and check-in." },
];

export default function ShortletsPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_60%_at_80%_0%,rgba(255,255,255,0.12),transparent_70%)]"
        />
        <div className="mx-auto max-w-5xl px-5 py-14 text-center sm:px-8 sm:py-20">
          <p className="mx-auto inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] text-brand-100">
            <Moon aria-hidden="true" className="size-3.5" />
            WALE Shortlets
          </p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Reliable shortlets you can book with confidence
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-7 text-white/80">
            Furnished apartments by the night, near campus and in the city —
            from studios to duplexes. Verified by our team, priced honestly,
            and hosted by people you can name.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/properties?term=shortlet">
              <Button size="lg" className="bg-white text-brand-900 hover:bg-brand-50">
                Browse shortlets
                <ArrowRight aria-hidden="true" className="size-4" />
              </Button>
            </Link>
            <Link href="/map?term=shortlet">
              <Button
                size="lg"
                tone="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10"
              >
                See them on the map
              </Button>
            </Link>
            <Link href="#list-your-shortlet">
              <Button
                size="lg"
                tone="outline"
                className="border-white/30 bg-transparent text-white hover:bg-white/10"
              >
                List your shortlet
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="shortlet-promises-title" className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-800">Why WALE shortlets</p>
            <h2 id="shortlet-promises-title" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Short stays without the usual risk
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink-600 sm:text-base">
              Shortlet scams cost guests money and peace of mind. We bring the
              same checks we use for long-term homes to every short stay.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {promises.map((promise) => (
              <li key={promise.title} className="rounded-2xl border border-ink-200 bg-white p-5 shadow-sm">
                <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-800">
                  <promise.icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="text-base font-bold text-ink-900">{promise.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-600">{promise.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="shortlet-listings-title" className="border-y border-ink-100 bg-ink-50/60 py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="mb-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-800">Available now</p>
            <h2 id="shortlet-listings-title" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Shortlets on WALE
            </h2>
          </div>
          <FeaturedListings limit={6} term="shortlet" verifiedOnly={false} />
        </div>
      </section>

      <section aria-labelledby="shortlet-occasions-title" className="py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-800">Made for</p>
            <h2 id="shortlet-occasions-title" className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Whenever you need a place for a few nights
            </h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {occasions.map((occasion) => (
                <li key={occasion.title} className="flex gap-3 rounded-xl border border-ink-200 bg-white p-4">
                  <occasion.icon aria-hidden="true" className="size-5 shrink-0 text-brand-800" />
                  <span>
                    <span className="block text-sm font-bold text-ink-900">{occasion.title}</span>
                    <span className="mt-0.5 block text-xs leading-5 text-ink-600">{occasion.body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-800">How it works</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Book in three steps</h2>
            <ol className="mt-6 flex flex-col gap-3">
              {steps.map((step, index) => (
                <li key={step.title} className="flex gap-4 rounded-xl border border-ink-200 bg-white p-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-extrabold text-brand-800">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-bold text-ink-900">{step.title}</span>
                    <span className="mt-0.5 block text-sm leading-6 text-ink-600">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-xs leading-5 text-ink-500">
              Never pay for a shortlet before confirming the host and the
              apartment. If anyone asks you to, <Link href="/contact?topic=report" className="font-semibold text-brand-800 hover:underline">report it to us</Link>.
            </p>
          </div>
        </div>
      </section>

      <section
        id="list-your-shortlet"
        aria-labelledby="list-shortlet-title"
        className="scroll-mt-20 pb-14 sm:pb-20"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col items-start gap-6 rounded-3xl bg-brand-950 p-8 text-white sm:p-10 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <KeyRound aria-hidden="true" className="size-8 text-brand-200" />
              <h2 id="list-shortlet-title" className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
                Landlords and agents: list your shortlet on WALE
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/75 sm:text-base">
                Studios, serviced apartments, flats, duplexes — list any type
                of apartment as a shortlet or for yearly rent. Create a
                landlord account, choose &ldquo;Shortlet&rdquo; on the upload form,
                and we&apos;ll verify it so guests book with confidence.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/signup?role=landlord">
                <Button size="lg" className="bg-white text-brand-900 hover:bg-brand-50">
                  Create a landlord account
                </Button>
              </Link>
              <Link href="/landlord/upload-property">
                <Button
                  size="lg"
                  tone="outline"
                  className="border-white/30 bg-transparent text-white hover:bg-white/10"
                >
                  Upload a shortlet
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
