import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowLeft, ArrowRight, Clock, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { PublicShell } from "@/components/site/PublicShell";
import { BrandLogo } from "@/components/site/BrandLogo";
import { business, mapsSearchUrl, whatsappLink } from "@/config/business";
import { dojoQueryOptions, dojosQueryOptions } from "@/lib/public-queries";
import { DAYS, INQUIRY_PROGRAMS, findNextSlot, formatTime12 } from "@/lib/programs";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dojos/$slug")({
  loader: async ({ context, params }) => {
    const [result] = await Promise.all([
      context.queryClient.ensureQueryData(dojoQueryOptions(params.slug)),
      context.queryClient.ensureQueryData(dojosQueryOptions),
    ]);
    if (!result) throw notFound();
    return { name: result.dojo.name, area: result.dojo.area };
  },
  head: ({ params, loaderData }) => {
    const title = loaderData ? `${loaderData.name}, ${loaderData.area} | Keeayo Academy Dojo` : "Dojo | Keeayo Academy";
    const description = loaderData
      ? `Visit Keeayo Academy ${loaderData.name} in ${loaderData.area}. See the address, programs and weekly class timings, and book a free trial.`
      : "Keeayo Academy dojo details.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "place" },
        { property: "og:url", content: `/dojos/${params.slug}` },
        { name: "twitter:card", content: "summary" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
      links: [{ rel: "canonical", href: `/dojos/${params.slug}` }],
    };
  },
  component: DojoPage,
});

function DojoPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(dojoQueryOptions(slug));
  const [filter, setFilter] = useState<string>("All");
  if (!data) return null;
  const { dojo, slots, notices, cancelledTodayIds, today } = data;

  const cancelled = new Set(cancelledTodayIds);
  const filtered = filter === "All" ? slots : slots.filter((slot) => slot.program === filter);
  const nextSlot = findNextSlot(filtered, today, cancelled);
  const address = [dojo.address, dojo.pincode ?? business.address.pincode].filter(Boolean).join(" - ");
  const phone = dojo.phone || business.phone;
  const wa = whatsappLink(dojo.phone || business.whatsappNumber);
  const directions = dojo.maps_url || mapsSearchUrl(dojo.address);

  return (
    <PublicShell>
      <section className="kinu-grid-lines border-b border-border pb-14 pt-28 md:pb-20 md:pt-36">
        <div className="kinu-container">
          <Link to="/" hash="locations" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-muted-foreground transition-colors hover:text-foreground"><ArrowLeft size={15} /> Back to all dojos</Link>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold"><MapPin size={14} /> {dojo.area}</p>
              <h1 className="kinu-display mt-4 text-6xl sm:text-7xl md:text-8xl">{dojo.name}</h1>
              <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground">{address}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href={`/?dojo=${encodeURIComponent(dojo.slug)}#contact`} className="inline-flex h-12 items-center gap-2 rounded-sm bg-kinu-red px-6 text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground transition-colors hover:bg-kinu-red/90">Book a free trial <ArrowRight className="size-4" /></a>
                <a href={directions} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-sm border border-border px-5 text-xs font-bold uppercase tracking-[0.1em] transition-colors hover:border-kinu-gold hover:text-kinu-gold"><Navigation className="size-4" /> Get directions</a>
                {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 items-center gap-2 rounded-sm border border-border px-5 text-xs font-bold uppercase tracking-[0.1em] transition-colors hover:border-kinu-gold hover:text-kinu-gold"><MessageCircle className="size-4" /> WhatsApp</a>}
              </div>
            </div>
            <div className="relative aspect-[4/3] overflow-hidden border border-border bg-muted">
              {dojo.photo_url ? <img src={dojo.photo_url} alt={`${dojo.name}, Keeayo Academy dojo in ${dojo.area}`} className="size-full object-cover" /> : <div className="grid size-full place-items-center bg-card"><BrandLogo size={120} className="opacity-90" /></div>}
            </div>
          </div>
          <dl className="mt-12 grid gap-px border border-border bg-border sm:grid-cols-2">
            <div className="bg-background p-5"><dt className="flex items-center gap-2 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted-foreground"><Phone size={13} /> Phone / WhatsApp</dt><dd className="mt-2 font-semibold">{phone}</dd></div>
            <div className="bg-background p-5"><dt className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">Programs taught</dt><dd className="mt-2 flex flex-wrap gap-2">{dojo.programs.length ? dojo.programs.map((program) => <span key={program} className="border border-border px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.06em]">{program}</span>) : <span className="text-sm text-muted-foreground">To be announced</span>}</dd></div>
          </dl>
        </div>
      </section>

      <section id="timings" className="kinu-section">
        <div className="kinu-container">
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold"><Clock size={14} /> Weekly timetable · India Standard Time</p>
              <h2 className="kinu-display mt-3 text-5xl sm:text-6xl">Class Timings</h2>
            </div>
            {nextSlot && <p className="inline-flex w-fit items-center gap-2 rounded-full border border-kinu-red/50 bg-kinu-red/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.08em] text-kinu-red">Next class · {DAYS[nextSlot.day_of_week - 1]} {formatTime12(nextSlot.start_time)} · {nextSlot.program}</p>}
          </div>

          {notices.map((notice) => <div key={notice.id} role="status" className="mb-4 flex items-start gap-3 border border-kinu-gold/50 bg-kinu-gold/10 p-4 text-sm"><AlertTriangle className="mt-0.5 size-4 shrink-0 text-kinu-gold" /><p>{notice.message}</p></div>)}

          {slots.length === 0 ? <div className="border border-dashed border-border p-10 text-center"><Clock className="mx-auto size-7 text-muted-foreground" /><p className="mt-4 font-display text-2xl font-bold uppercase">Timings will be updated soon</p><p className="mt-2 text-sm text-muted-foreground">Want to train here sooner? Book a free trial and we’ll share the current batches.</p></div> : <>
            <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Filter by program">
              {["All", ...INQUIRY_PROGRAMS].map((program) => <button key={program} type="button" aria-pressed={filter === program} onClick={() => setFilter(program)} className={cn("h-9 rounded-full border px-4 text-[0.68rem] font-bold uppercase tracking-[0.08em] transition-colors", filter === program ? "border-kinu-red bg-kinu-red text-primary-foreground" : "border-border text-muted-foreground hover:text-foreground")}>{program}</button>)}
            </div>
            <div className="grid gap-3 lg:grid-cols-7 lg:gap-px lg:border lg:border-border lg:bg-border">
              {DAYS.map((day, index) => {
                const dayNumber = index + 1;
                const isToday = today.dayOfWeek === dayNumber;
                const daySlots = filtered.filter((slot) => slot.day_of_week === dayNumber);
                return <div key={day} className={cn("border border-border bg-background p-4 lg:border-0", isToday && "ring-1 ring-inset ring-kinu-red lg:bg-accent/40")} aria-current={isToday ? "date" : undefined}>
                  <h3 className="flex items-center justify-between font-display text-xl font-bold uppercase"><span>{day}</span>{isToday && <span className="rounded-full bg-kinu-red px-2 py-0.5 font-sans text-[0.58rem] tracking-[0.08em] text-primary-foreground">Today</span>}</h3>
                  {daySlots.length === 0 ? <p className="mt-3 text-xs text-muted-foreground/70">No classes</p> : <ul className="mt-3 grid gap-3">
                    {daySlots.map((slot) => {
                      const isCancelled = isToday && cancelled.has(slot.id);
                      const isNext = nextSlot?.id === slot.id;
                      return <li key={slot.id} className={cn("border-l-2 pl-3", isNext ? "border-kinu-red" : "border-border", isCancelled && "opacity-60")}>
                        <p className={cn("text-sm font-semibold", isCancelled && "line-through")}>{formatTime12(slot.start_time)} to {formatTime12(slot.end_time)}</p>
                        <p className="text-xs font-bold uppercase tracking-[0.06em] text-kinu-gold">{slot.program}</p>
                        <p className="text-xs text-muted-foreground">{slot.level}{slot.coach_name ? ` · ${slot.coach_name}` : ""}</p>
                        {slot.note && <p className="mt-0.5 text-xs text-muted-foreground">{slot.note}</p>}
                        {isCancelled && <p className="mt-1 text-[0.65rem] font-bold uppercase text-destructive">Cancelled today</p>}
                        {isNext && !isCancelled && <p className="mt-1 text-[0.65rem] font-bold uppercase text-kinu-red">Next class</p>}
                      </li>;
                    })}
                  </ul>}
                </div>;
              })}
            </div>
            <p className="mt-5 text-xs text-muted-foreground">Timings may change. Please confirm with the academy before your first visit.</p>
          </>}
        </div>
      </section>
    </PublicShell>
  );
}
