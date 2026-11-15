import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Facebook, Instagram, Mail, MapPin, Phone, Youtube } from "lucide-react";
import { BrandLogo } from "@/components/site/BrandLogo";
import { business, fullAddress, mapsSearchUrl } from "@/config/business";
import { dojosQueryOptions } from "@/lib/public-queries";

const explore = [
  { label: "Programs", href: "/#programs" },
  { label: "Dojos", href: "/#locations" },
  { label: "Instructors", href: "/#instructors" },
  { label: "Free Trial / Contact", href: "/#contact" },
];

function FooterHeading({ children }: { children: string }) {
  return <h2 className="mb-4 text-[0.68rem] font-bold uppercase tracking-[0.14em] text-kinu-gold">{children}</h2>;
}

export function SiteFooter() {
  const { data: dojos } = useQuery(dojosQueryOptions);
  const socials = [
    { label: "Instagram", href: business.social.instagram, Icon: Instagram },
    { label: "YouTube", href: business.social.youtube, Icon: Youtube },
    { label: "Facebook", href: business.social.facebook, Icon: Facebook },
  ].filter((item) => item.href);
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border bg-card/50">
      <div className="kinu-container grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
        <div>
          <a href="/#top" className="flex items-center gap-3" aria-label="Keeayo Academy home">
            <BrandLogo size={52} />
            <span className="font-display text-2xl font-bold uppercase leading-none">Keeayo <span className="text-kinu-gold">Academy</span></span>
          </a>
          <p className="mt-4 max-w-xs text-sm leading-6 text-muted-foreground">{business.tagline}</p>
          {socials.length > 0 && <div className="mt-5 flex gap-2">
            {socials.map(({ label, href, Icon }) => <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={`${business.name} on ${label}`} className="grid size-10 place-items-center rounded-full border border-border transition-colors hover:border-kinu-gold hover:text-kinu-gold"><Icon className="size-4" /></a>)}
          </div>}
        </div>
        <div>
          <FooterHeading>Explore</FooterHeading>
          <ul className="grid gap-2.5 text-sm">
            {explore.map((item) => <li key={item.href}><a href={item.href} className="text-muted-foreground transition-colors hover:text-foreground">{item.label}</a></li>)}
          </ul>
        </div>
        <div>
          <FooterHeading>Our Dojos</FooterHeading>
          <ul className="grid gap-2.5 text-sm">
            {(dojos ?? []).map((dojo) => <li key={dojo.id}><Link to="/dojos/$slug" params={{ slug: dojo.slug }} className="text-muted-foreground transition-colors hover:text-foreground">{dojo.name}</Link></li>)}
            {dojos && dojos.length === 0 && <li className="text-muted-foreground">Dojo details coming soon</li>}
          </ul>
        </div>
        <div>
          <FooterHeading>Contact</FooterHeading>
          <ul className="grid gap-3 text-sm text-muted-foreground">
            <li className="flex gap-2.5"><MapPin className="mt-0.5 size-4 shrink-0 text-kinu-red" /><span>{fullAddress}</span></li>
            <li className="flex gap-2.5"><Phone className="mt-0.5 size-4 shrink-0 text-kinu-red" /><span>{business.phone}</span></li>
            <li className="flex gap-2.5"><Mail className="mt-0.5 size-4 shrink-0 text-kinu-red" /><span>{business.email}</span></li>
            <li><a href={mapsSearchUrl(fullAddress)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-foreground hover:text-kinu-gold">Open in Google Maps <ArrowUpRight className="size-3.5 text-kinu-red" /></a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="kinu-container flex flex-col gap-3 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {business.name}. All rights reserved.</p>
          <a href="/admin" rel="nofollow" className="w-fit text-muted-foreground/70 transition-colors hover:text-foreground">Admin Login</a>
        </div>
      </div>
    </footer>
  );
}
