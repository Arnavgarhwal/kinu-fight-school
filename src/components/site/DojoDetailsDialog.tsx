import { useQuery } from "@tanstack/react-query";
import { MapPin, Navigation, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { business, mapsSearchUrl } from "@/config/business";
import { dojoQueryOptions } from "@/lib/public-queries";
import { DAYS, formatTime12 } from "@/lib/programs";

export function DojoDetailsDialog({ slug, open, onOpenChange }: { slug: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { data, isLoading, error } = useQuery(dojoQueryOptions(slug));
  const dojo = data?.dojo;
  const address = dojo ? [dojo.address, dojo.pincode ?? business.address.pincode].filter(Boolean).join(" - ") : "";
  const directions = dojo?.maps_url || (address ? mapsSearchUrl(address) : "");

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-3xl">
      {isLoading ? <p className="py-10 text-sm text-muted-foreground">Loading dojo details…</p> : error || !data ? <p role="alert" className="py-10 text-sm text-destructive">This dojo’s details couldn’t be loaded.</p> : <>
        <DialogHeader className="pr-8 text-left">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold"><MapPin size={14} /> {dojo?.area}</p>
          <DialogTitle className="kinu-display mt-2 text-4xl sm:text-5xl">{dojo?.name}</DialogTitle>
          <DialogDescription className="max-w-2xl text-sm leading-6">{address}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-3">
          {directions && <a href={directions} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 border border-border px-4 text-xs font-bold uppercase tracking-[0.08em] transition-colors hover:border-kinu-gold hover:text-kinu-gold"><Navigation size={15} /> Google Maps</a>}
          {dojo?.phone && <a href={`tel:${dojo.phone}`} className="inline-flex h-10 items-center gap-2 border border-border px-4 text-xs font-bold uppercase tracking-[0.08em] transition-colors hover:border-kinu-gold hover:text-kinu-gold"><Phone size={15} /> {dojo.phone}</a>}
        </div>
        <section className="border-t border-border pt-5" aria-labelledby="dojo-dialog-schedule">
          <h3 id="dojo-dialog-schedule" className="font-display text-2xl font-bold uppercase">Class days & times</h3>
          {data.slots.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Class times will be announced soon.</p> : <div className="mt-4 divide-y divide-border border-y border-border">
            {DAYS.map((day, index) => {
              const daySlots = data.slots.filter((slot) => slot.day_of_week === index + 1);
              if (!daySlots.length) return null;
              return <div key={day} className="grid gap-3 py-3 sm:grid-cols-[7rem_1fr]">
                <h4 className="text-xs font-bold uppercase text-kinu-gold">{day}</h4>
                <ul className="grid gap-2">
                  {daySlots.map((slot) => <li key={slot.id} className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
                    <span className="font-semibold">{formatTime12(slot.start_time)}–{formatTime12(slot.end_time)}</span>
                    <span>{slot.program} <span className="text-muted-foreground">· {slot.level}{slot.coach_name ? ` · ${slot.coach_name}` : ""}</span></span>
                  </li>)}
                </ul>
              </div>;
            })}
          </div>}
        </section>
        <section className="border-t border-border pt-5" aria-labelledby="dojo-dialog-testimonials">
          <h3 id="dojo-dialog-testimonials" className="font-display text-2xl font-bold uppercase">From our students</h3>
          {data.testimonials.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Student stories will be shared here.</p> : <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {data.testimonials.map((testimonial) => <blockquote key={testimonial.id} className="border-l-2 border-kinu-gold bg-card/60 p-4">
              <p className="text-sm leading-6">“{testimonial.quote}”</p>
              <footer className="mt-3 text-xs font-bold uppercase tracking-[0.08em] text-kinu-gold">{testimonial.student_name}</footer>
            </blockquote>)}
          </div>}
        </section>
      </>}
    </DialogContent>
  </Dialog>;
}