import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarClock, Check, LineChart, MapPin, Shield, Sparkles, Target, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PublicShell } from "@/components/site/PublicShell";
import { submitKinuInquiry } from "@/lib/kinu-admin.functions";
import { coachesQueryOptions, dojosQueryOptions } from "@/lib/public-queries";
import { DISCIPLINES, INQUIRY_PROGRAMS, PERSONAL_TRAINING, PT_GOALS, PT_TIMINGS, programCards, type InquiryProgram } from "@/lib/programs";
import { business } from "@/config/business";
import academyHero from "@/assets/kinu-training-hero.mp4.asset.json";
import academyBanner from "@/assets/kinu-training-banner.mp4.asset.json";

const HERO_VIDEO = academyHero.url;
const SECONDARY_BANNER_VIDEO = academyBanner.url;
const DESCRIPTION = "Martial arts in Thane at Keeayo Academy: karate, jiu-jitsu, boxing, kickboxing, wrestling, Kudo and MMA, plus one-on-one personal training. Book a free trial.";

const structuredData = {
  "@context": "https://schema.org",
  "@type": "SportsActivityLocation",
  name: business.name,
  description: DESCRIPTION,
  founder: { "@type": "Person", name: business.owner },
  address: {
    "@type": "PostalAddress",
    streetAddress: business.address.street,
    addressLocality: business.address.locality,
    addressRegion: business.address.region,
    addressCountry: business.address.countryCode,
  },
  sport: [...DISCIPLINES],
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Keeayo Academy | Martial Arts in Thane for Every Level" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Keeayo Academy | Martial Arts in Thane for Every Level" },
      { property: "og:description", content: "Karate, jiu-jitsu, boxing, kickboxing, wrestling, Kudo and MMA in Thane. Find your strength and book a free trial at Keeayo Academy." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "/" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(structuredData) }],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(coachesQueryOptions),
      context.queryClient.ensureQueryData(dojosQueryOptions),
    ]);
  },
  component: KeeayoHome,
});

const inputClass = "h-12 rounded-sm border border-input bg-background px-3 text-sm text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring";
const labelClass = "grid gap-2 text-xs font-semibold text-muted-foreground";

function SectionHeading({ number, eyebrow, title, copy }: { number: string; eyebrow: string; title: ReactNode; copy?: string }) {
  return (
    <div className="mb-10 grid gap-5 md:mb-14 md:grid-cols-[1fr_0.7fr] md:items-end">
      <div>
        <div className="mb-4 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">
          <span className="font-display text-lg">{number}</span><span className="h-px w-8 bg-kinu-gold/70" />{eyebrow}
        </div>
        <h2 className="kinu-display text-5xl leading-[0.9] text-foreground sm:text-6xl md:text-7xl">{title}</h2>
      </div>
      {copy && <p className="max-w-md text-sm leading-7 text-muted-foreground md:justify-self-end">{copy}</p>}
    </div>
  );
}

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("");
}

function KeeayoHome() {
  const { data: coaches } = useSuspenseQuery(coachesQueryOptions);
  const { data: dojos } = useSuspenseQuery(dojosQueryOptions);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [program, setProgram] = useState<InquiryProgram | "">("");
  const [dojoId, setDojoId] = useState("");
  const submitInquiry = useServerFn(submitKinuInquiry);

  const headCoach = coaches.find((coach) => coach.role === "Head Coach");
  const otherCoaches = coaches.filter((coach) => coach.role !== "Head Coach");
  const isPt = program === PERSONAL_TRAINING;

  // Dojo pages link here with ?dojo=<slug> to pre-select that dojo.
  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("dojo");
    const match = slug ? dojos.find((dojo) => dojo.slug === slug) : undefined;
    if (match) setDojoId(match.id);
  }, [dojos]);

  async function handleInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const value = (key: string) => String(formData.get(key) ?? "");
    setSubmitting(true);
    try {
      await submitInquiry({
        data: {
          name: value("name"),
          phone: value("phone"),
          email: value("email"),
          program: value("program") as InquiryProgram,
          message: value("message"),
          website: value("website"),
          dojoId: value("dojoId"),
          ptTiming: isPt ? (value("ptTiming") as (typeof PT_TIMINGS)[number] | "") : "",
          ptGoal: isPt ? (value("ptGoal") as (typeof PT_GOALS)[number] | "") : "",
          ptDiscipline: isPt ? value("ptDiscipline") : "",
        },
      });
      setSubmitted(true);
      form.reset();
      setProgram("");
      toast.success("Your trial request is in. We’ll be in touch soon.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "We couldn’t send your request. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicShell>
      <section id="top" className="relative flex min-h-[48rem] items-end pt-20 md:min-h-[min(53rem,100svh)]">
        <video className="absolute inset-0 size-full object-cover object-[54%_38%] opacity-60 md:object-center" src={HERO_VIDEO} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
        <div className="kinu-video-shade absolute inset-0" />
        <div className="kinu-container relative z-10 grid min-h-[44rem] items-end pb-20 pt-28 md:min-h-[min(50rem,92svh)] md:grid-cols-[1fr_18rem] md:items-center md:pb-12">
          <div className="max-w-4xl">
            <div className="mb-6 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.18em] text-kinu-gold">
              <span className="inline-block size-2 bg-kinu-red" /> Keeayo Academy · Train together
            </div>
            <h1 className="kinu-display max-w-4xl text-[4.5rem] leading-[0.83] sm:text-8xl md:text-[8.25rem]">
              Find your <span className="text-kinu-red">strength.</span><br />Train with <span className="text-kinu-gold">purpose.</span>
            </h1>
            <div className="mt-8 flex max-w-2xl flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-md text-sm leading-7 text-foreground/75">A place to learn, grow, and move forward — one class, one goal, one community.</p>
              <Button asChild className="h-12 shrink-0 rounded-sm bg-kinu-red px-6 text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground hover:bg-kinu-red/90">
                <a href="#contact">Your first class starts here <ArrowRight /></a>
              </Button>
            </div>
          </div>
          <div className="mt-12 hidden border-l border-foreground/25 pl-5 md:block">
            <span className="font-display text-5xl font-bold text-kinu-gold">{String(DISCIPLINES.length).padStart(2, "0")}</span>
            <p className="mt-2 text-xs font-bold uppercase tracking-[0.12em] text-foreground/70">Disciplines.<br />One academy.</p>
            <a href="#about" aria-label="Scroll to about Keeayo Academy" className="mt-8 inline-flex size-10 items-center justify-center border border-foreground/25 transition-colors hover:border-kinu-gold hover:text-kinu-gold"><ArrowDown size={16} /></a>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-kinu-red/80 to-transparent" />
      </section>

      <div className="overflow-hidden border-y border-border bg-kinu-red py-3.5 text-primary-foreground">
        <div className="kinu-marquee flex w-max items-center gap-8 font-display text-lg font-bold uppercase tracking-[0.08em]">
          {[0, 1, 2, 3].map((key) => <span key={key} className="flex items-center gap-8"><span>Discipline</span><span className="text-kinu-gold">✳</span><span>Confidence</span><span className="text-kinu-gold">✳</span><span>Community</span><span className="text-kinu-gold">✳</span><span>Progress</span><span className="text-kinu-gold">✳</span></span>)}
        </div>
      </div>

      <section id="about" className="kinu-section kinu-grid-lines">
        <div className="kinu-container grid gap-12 md:grid-cols-[0.8fr_1.2fr] md:items-center">
          <div className="relative min-h-[19rem] overflow-hidden border border-border md:min-h-[30rem]">
            <video className="absolute inset-0 size-full object-cover object-[50%_58%]" src={SECONDARY_BANNER_VIDEO} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
            <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-background/5" />
            <span className="absolute bottom-5 left-5 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em]"><span className="size-2 bg-kinu-red" /> A stronger practice, together</span>
          </div>
          <div className="py-3 md:pl-10">
            <SectionHeading number="01" eyebrow="More than a martial art" title={<>A place to<br /><span className="text-kinu-gold">belong.</span></>} />
            <p className="max-w-xl text-base leading-8 text-muted-foreground">The mat is where we build more than skill. At Keeayo Academy, every student is met with respect, encouragement, and room to grow — wherever their journey begins.</p>
            <div className="mt-9 grid grid-cols-3 gap-4 border-t border-border pt-6">
              {[["01", "Show up"], ["02", "Keep learning"], ["03", "Lift each other"]].map(([n, label]) => <div key={n}><p className="font-display text-3xl font-bold text-kinu-red">{n}</p><p className="mt-1 text-[0.65rem] font-bold uppercase leading-4 tracking-[0.08em] text-muted-foreground">{label}</p></div>)}
            </div>
          </div>
        </div>
      </section>

      <section id="programs" className="kinu-section border-y border-border bg-card/35">
        <div className="kinu-container">
          <SectionHeading number="02" eyebrow="Find your discipline" title={<>Train your<br /><span className="text-kinu-red">way.</span></>} copy="Seven paths to strength. Discover the class that meets you where you are and helps you get where you want to go." />
          <div className="grid border-l border-t border-border sm:grid-cols-2 lg:grid-cols-3">
            {programCards.map((card, index) => <a key={card.name} href="#contact" onClick={() => setProgram(card.name)} className={`group relative flex min-h-64 flex-col justify-between overflow-hidden border-b border-r border-border p-6 transition-colors hover:bg-accent/60 md:min-h-72 md:p-8 ${index === programCards.length - 1 ? "sm:col-span-2 lg:col-span-3" : ""}`}>
              <span className="absolute right-5 top-3 font-display text-8xl font-bold leading-none text-foreground/[0.035] transition-colors group-hover:text-kinu-red/15">{card.mark}</span>
              <div className="relative z-10 flex items-start justify-between"><span className="font-display text-lg font-bold text-kinu-gold">{card.number}</span><span className="border border-border px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.08em] text-muted-foreground">{card.level}</span></div>
              <div className="relative z-10"><h3 className="kinu-display text-4xl transition-colors group-hover:text-kinu-red md:text-5xl">{card.name}</h3><p className="mt-3 max-w-xs text-sm leading-6 text-muted-foreground">{card.note}</p><span className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-foreground">Try a class <ArrowUpRight className="size-4 text-kinu-red transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span></div>
            </a>)}
          </div>
        </div>
      </section>

      <section id="personal-training" className="kinu-section kinu-grid-lines">
        <div className="kinu-container">
          <SectionHeading number="03" eyebrow="One-on-one" title={<>Personal<br /><span className="text-kinu-gold">Training.</span></>} copy="One-on-one coaching built around your goals, fitness level and schedule." />
          <div className="grid border-l border-t border-border md:grid-cols-[1fr_1fr_1fr_auto]">
            {[
              { Icon: Target, title: "Customised training plan", copy: "Sessions shaped around what you want to build." },
              { Icon: CalendarClock, title: "Flexible timings", copy: "Book one-on-one sessions at a time that suits you." },
              { Icon: LineChart, title: "Progress tracking", copy: "Your coach reviews your technique and training progress with you." },
            ].map(({ Icon, title, copy }) => <div key={title} className="border-b border-r border-border p-6 md:p-8">
              <span className="grid size-10 place-items-center border border-border text-kinu-red"><Icon size={18} /></span>
              <h3 className="mt-6 font-display text-2xl font-bold uppercase">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p>
            </div>)}
            <div className="flex items-center border-b border-r border-border p-6 md:p-8">
              <Button asChild className="h-12 w-full rounded-sm bg-kinu-red px-6 text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground hover:bg-kinu-red/90 md:w-auto">
                <a href="#contact" onClick={() => setProgram(PERSONAL_TRAINING)}>Enquire about PT <ArrowRight /></a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="relative isolate overflow-hidden border-y border-border py-20 md:py-28">
        <video className="absolute inset-0 -z-20 size-full object-cover object-center" src={SECONDARY_BANNER_VIDEO} autoPlay muted loop playsInline preload="metadata" aria-hidden="true" />
        <div className="absolute inset-0 -z-10 bg-background/80" />
        <div className="kinu-container flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl"><div className="mb-4 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.16em] text-kinu-gold"><Sparkles className="size-4" /> Your first class is the first step</div><h2 className="kinu-display text-5xl sm:text-6xl md:text-8xl">Show up.<br /><span className="text-kinu-red">Grow stronger.</span></h2></div>
          <Button asChild className="h-12 shrink-0 rounded-sm bg-kinu-gold px-6 text-xs font-bold uppercase tracking-[0.1em] text-background hover:bg-kinu-gold/90"><a href="#contact">Start with a free trial <ArrowRight /></a></Button>
        </div>
      </section>

      <section id="locations" className="kinu-section kinu-grid-lines">
        <div className="kinu-container">
          <SectionHeading number="04" eyebrow="Come train with us" title={<>Dojo<br /><span className="text-kinu-red">Locations.</span></>} copy="There’s room on the mat for you. Pick a dojo to see its address, programs and class timings." />
          <div className="grid gap-px border border-border bg-border md:grid-cols-2">
            {dojos.map((dojo, index) => <div key={dojo.id} className="flex min-h-52 flex-col justify-between bg-background p-6 md:min-h-64 md:p-9">
              <div className="flex items-center justify-between"><span className="grid size-10 place-items-center border border-border text-kinu-gold"><MapPin size={18} /></span><span className="font-display text-3xl text-foreground/10">{String(index + 1).padStart(2, "0")}</span></div>
              <div><h3 className="kinu-display text-3xl md:text-4xl">{dojo.name}</h3><p className="mt-2 text-sm text-muted-foreground">{dojo.area}</p></div>
              <Link to="/dojos/$slug" params={{ slug: dojo.slug }} className="mt-5 inline-flex h-11 w-fit items-center gap-2 rounded-sm border border-border px-4 text-xs font-bold uppercase tracking-[0.1em] transition-colors hover:border-kinu-red hover:text-kinu-red">View dojo <ArrowUpRight size={15} className="text-kinu-red" /></Link>
            </div>)}
            {dojos.length < 2 && <div className="flex min-h-52 flex-col justify-between bg-background p-6 md:min-h-64 md:p-9">
              <div className="flex items-center justify-between"><span className="grid size-10 place-items-center border border-dashed border-border text-muted-foreground"><MapPin size={18} /></span><span className="font-display text-3xl text-foreground/10">{String(dojos.length + 1).padStart(2, "0")}</span></div>
              <div><h3 className="kinu-display text-3xl text-muted-foreground md:text-4xl">Coming soon</h3><p className="mt-2 text-sm text-muted-foreground">A new Keeayo Academy dojo is on the way.</p></div>
              <span />
            </div>}
          </div>
        </div>
      </section>

      <section id="instructors" className="kinu-section border-y border-border bg-card/35">
        <div className="kinu-container">
          <SectionHeading number="05" eyebrow="Guided by experience" title={<>The people<br />behind the <span className="text-kinu-gold">practice.</span></>} copy={headCoach ? `Train with ${headCoach.name}, our Head Coach, and the Keeayo Academy coaching team.` : "Meet the Keeayo Academy coaching team."} />
          {coaches.length === 0 ? <p className="border border-border p-10 text-center text-sm text-muted-foreground">Our coaching team will be introduced here soon.</p> : <div className="grid border-l border-t border-border sm:grid-cols-2 lg:grid-cols-3">
            {headCoach && <article className="grid border-b border-r border-border sm:col-span-2 sm:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:col-span-3 lg:grid-cols-[minmax(0,0.55fr)_minmax(0,1.45fr)]">
              <div className="aspect-[3/4] overflow-hidden bg-muted sm:aspect-auto sm:min-h-80">
                {headCoach.photo_url ? <img src={headCoach.photo_url} alt={`${headCoach.name}, ${headCoach.role} of Keeayo Academy`} className="size-full object-cover object-top" /> : <div className="grid size-full place-items-center font-display text-7xl font-bold text-foreground/15">{initials(headCoach.name)}</div>}
              </div>
              <div className="flex flex-col justify-center p-6 md:p-10"><p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase text-kinu-gold"><Trophy size={15} /> {headCoach.role}</p><h3 className="font-display text-3xl font-bold uppercase md:text-5xl">{headCoach.name}</h3>{headCoach.bio && <p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">{headCoach.bio}</p>}{headCoach.specialization && <span className="mt-6 flex items-center gap-2 text-xs font-semibold uppercase text-foreground/70"><Shield size={15} className="text-kinu-red" /> {headCoach.specialization}</span>}{headCoach.certifications && <p className="mt-4 text-sm leading-6 text-muted-foreground">{headCoach.certifications}</p>}{headCoach.experience && <p className="mt-3 text-sm text-muted-foreground">{headCoach.experience}</p>}<div className="mt-5 flex flex-wrap gap-4 text-sm">{headCoach.contact_phone && <a className="font-semibold text-kinu-gold hover:text-foreground" href={`tel:${headCoach.contact_phone}`}>{headCoach.contact_phone}</a>}{headCoach.contact_email && <a className="font-semibold text-kinu-gold hover:text-foreground" href={`mailto:${headCoach.contact_email}`}>{headCoach.contact_email}</a>}</div></div>
            </article>}
            {otherCoaches.map((coach) => <article key={coach.id} className="border-b border-r border-border p-5 md:p-6">
              <div className="mb-5 aspect-[4/3] overflow-hidden bg-muted">
                {coach.photo_url ? <img src={coach.photo_url} alt={`${coach.name}, ${coach.role} at Keeayo Academy`} className="size-full object-cover object-top" /> : <div className="kinu-grid-lines grid size-full place-items-center"><span className="grid size-20 place-items-center rounded-full border border-border bg-background font-display text-3xl font-bold text-muted-foreground" aria-hidden="true">{initials(coach.name)}</span></div>}
              </div>
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-kinu-gold">{coach.role}</p>
              <h3 className="mt-1 font-display text-2xl font-bold uppercase">{coach.name}</h3>
              {coach.specialization && <p className="mt-1 text-xs text-muted-foreground">{coach.specialization}</p>}
              {coach.certifications && <p className="mt-3 text-sm leading-6 text-muted-foreground">{coach.certifications}</p>}
              {coach.experience && <p className="mt-3 text-sm text-muted-foreground">{coach.experience}</p>}
              {(coach.contact_phone || coach.contact_email) && <div className="mt-4 grid gap-2 text-sm">{coach.contact_phone && <a className="font-semibold text-kinu-gold hover:text-foreground" href={`tel:${coach.contact_phone}`}>{coach.contact_phone}</a>}{coach.contact_email && <a className="break-all font-semibold text-kinu-gold hover:text-foreground" href={`mailto:${coach.contact_email}`}>{coach.contact_email}</a>}</div>}
            </article>)}
          </div>}
        </div>
      </section>

      <section id="contact" className="kinu-section">
        <div className="kinu-container grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <SectionHeading number="06" eyebrow="Your next chapter" title={<>Start with<br />one <span className="text-kinu-red">class.</span></>} />
            <p className="max-w-md text-sm leading-7 text-muted-foreground">Tell us a little about what you’re looking for. We’ll help you choose a class and get started.</p>
            <div className="mt-8 flex gap-4 border-t border-border pt-6"><span className="grid size-10 shrink-0 place-items-center border border-border text-kinu-gold"><Shield size={17} /></span><p className="text-xs leading-6 text-muted-foreground">New to martial arts? No experience needed. We’ll meet you where you are.</p></div>
          </div>
          <div className="border border-border bg-card p-5 sm:p-8 md:p-10">
            {submitted ? <div className="flex min-h-80 flex-col items-start justify-center"><span className="grid size-12 place-items-center bg-kinu-red text-primary-foreground"><Check size={22} /></span><p className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-kinu-gold">Request received</p><h3 className="kinu-display mt-3 text-4xl">See you on the mat.</h3><p className="mt-3 max-w-md text-sm leading-7 text-muted-foreground">Thanks for reaching out. Keeayo Academy has your details and will be in touch.</p><Button variant="outline" className="mt-7 rounded-sm" onClick={() => setSubmitted(false)}>Send another request</Button></div> : <form onSubmit={handleInquiry} className="space-y-5">
              <div><p className="text-xs font-bold uppercase tracking-[0.12em] text-kinu-gold">Book a free trial</p><h3 className="kinu-display mt-2 text-4xl">Let’s get you started.</h3></div>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={labelClass}>Your name<input required name="name" autoComplete="name" maxLength={100} placeholder="Full name" className={inputClass} /></label>
                <label className={labelClass}>Phone number<input required name="phone" type="tel" autoComplete="tel" maxLength={30} placeholder="Best number to reach you" className={inputClass} /></label>
              </div>
              <label className={labelClass}>Email address <span className="font-normal">(optional)</span><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" className={inputClass} /></label>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={labelClass}>Class you’re interested in<select required name="program" value={program} onChange={(event) => setProgram(event.target.value as InquiryProgram | "")} className={inputClass}><option value="" disabled>Choose a program</option>{INQUIRY_PROGRAMS.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
                <label className={labelClass}>Preferred dojo<select name="dojoId" value={dojoId} onChange={(event) => setDojoId(event.target.value)} className={inputClass}><option value="">No preference</option>{dojos.map((dojo) => <option key={dojo.id} value={dojo.id}>{dojo.name} — {dojo.area}</option>)}</select></label>
              </div>
              {isPt && <fieldset className="grid gap-5 border border-border p-4 sm:grid-cols-3">
                <legend className="px-1 text-xs font-bold uppercase tracking-[0.1em] text-kinu-gold">Personal Training <span className="font-normal normal-case tracking-normal text-muted-foreground">(optional)</span></legend>
                <label className={labelClass}>Preferred timing<select name="ptTiming" defaultValue="" className={inputClass}><option value="">Any time</option>{PT_TIMINGS.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className={labelClass}>Main goal<select name="ptGoal" defaultValue="" className={inputClass}><option value="">Choose a goal</option>{PT_GOALS.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label className={labelClass}>Discipline<select name="ptDiscipline" defaultValue="" className={inputClass}><option value="">Not sure yet</option>{DISCIPLINES.map((item) => <option key={item}>{item}</option>)}</select></label>
              </fieldset>}
              <label className={labelClass}>Anything you’d like us to know? <span className="font-normal">(optional)</span><textarea name="message" maxLength={1200} rows={3} placeholder="Your goals or questions" className="resize-y rounded-sm border border-input bg-background px-3 py-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring" /></label>
              <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
              <Button type="submit" disabled={submitting} className="h-12 w-full rounded-sm bg-kinu-red text-xs font-bold uppercase tracking-[0.12em] text-primary-foreground hover:bg-kinu-red/90">{submitting ? "Sending your request…" : "Request your free trial"} <ArrowRight /></Button>
              <p className="text-center text-[0.68rem] leading-5 text-muted-foreground">Your details are shared with the Keeayo Academy team to respond to your request.</p>
            </form>}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
