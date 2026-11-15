import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/site/BrandLogo";
import { ThemeToggle } from "@/components/site/ThemeToggle";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { label: "Programs", id: "programs" },
  { label: "Dojos", id: "locations" },
  { label: "Instructors", id: "instructors" },
  { label: "Contact", id: "contact" },
] as const;

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function SiteHeader() {
  const [hidden, setHidden] = useState(false);
  const [pastHero, setPastHero] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Slide away on scroll down, back on scroll up. Always visible near the top or with the menu open.
  useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastY;
        if (y < 80) setHidden(false);
        else if (delta > 6) setHidden(true);
        else if (delta < -6) setHidden(false);
        setPastHero(y > window.innerHeight * 0.75);
        lastY = y;
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Track the section in view (home page only).
  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter((el): el is HTMLElement => Boolean(el));
    if (!sections.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio);
      if (visible[0]) setActiveId(visible[0].target.id);
    }, { rootMargin: "-35% 0px -55% 0px", threshold: [0, 0.25, 0.5] });
    sections.forEach((section) => observer.observe(section));
    const onTop = () => { if (window.scrollY < 200) setActiveId(null); };
    window.addEventListener("scroll", onTop, { passive: true });
    return () => { observer.disconnect(); window.removeEventListener("scroll", onTop); };
  }, []);

  const pillTarget = hoverId ?? activeId;
  const measure = useCallback(() => {
    const nav = navRef.current;
    if (!nav || !pillTarget) { setPill(null); return; }
    const link = nav.querySelector<HTMLElement>(`[data-nav-id="${pillTarget}"]`);
    if (!link) { setPill(null); return; }
    setPill({ left: link.offsetLeft, width: link.offsetWidth });
  }, [pillTarget]);
  useIsoLayoutEffect(() => { measure(); }, [measure]);
  useEffect(() => {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  // Mobile menu: Escape, outside tap, focus management.
  useEffect(() => {
    if (!menuOpen) return;
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMenuOpen(false); toggleRef.current?.focus(); }
    };
    const onPointer = (event: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onPointer); };
  }, [menuOpen]);

  const visible = !hidden || menuOpen;

  return (
    <header
      ref={headerRef}
      className={cn("kinu-site-header", !visible && "is-hidden", pastHero && "is-solid", menuOpen && "is-open")}
    >
      <div className="kinu-header-bar">
        <a href="/#top" className="flex min-w-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label="Keeayo Academy home">
          <BrandLogo size={38} />
          <span className="truncate font-display text-xl font-bold uppercase leading-none tracking-[0.04em]">Keeayo <span className="text-kinu-gold">Academy</span></span>
        </a>
        <nav aria-label="Main navigation" className="hidden lg:block">
          <div ref={navRef} className="relative flex items-center gap-1" onMouseLeave={() => setHoverId(null)}>
            <span aria-hidden="true" className={cn("kinu-nav-pill", pill ? "opacity-100" : "opacity-0")} style={pill ? { transform: `translateX(${pill.left}px)`, width: pill.width } : undefined} />
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                data-nav-id={item.id}
                href={`/#${item.id}`}
                onMouseEnter={() => setHoverId(item.id)}
                onFocus={() => setHoverId(item.id)}
                onBlur={() => setHoverId(null)}
                aria-current={activeId === item.id ? "true" : undefined}
                className={cn("relative z-10 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.1em] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", pillTarget === item.id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle className="hidden lg:grid" />
          <a href="/#contact" className="hidden h-10 items-center gap-1.5 rounded-full bg-kinu-red px-5 text-xs font-bold uppercase tracking-[0.1em] text-primary-foreground outline-none transition-colors hover:bg-kinu-red/90 focus-visible:ring-2 focus-visible:ring-ring sm:inline-flex">
            Free Trial <ArrowUpRight className="size-4" />
          </a>
          <button
            ref={toggleRef}
            type="button"
            className="kinu-glass-control grid size-10 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      <div id="mobile-menu" ref={panelRef} className={cn("kinu-mobile-panel lg:hidden", menuOpen && "is-open")} hidden={!menuOpen}>
        <nav aria-label="Mobile navigation" className="grid">
          {NAV_ITEMS.map((item) => (
            <a key={item.id} href={`/#${item.id}`} onClick={() => setMenuOpen(false)} className="border-b border-border/60 py-3.5 text-sm font-semibold uppercase tracking-[0.08em] outline-none focus-visible:text-kinu-gold">
              {item.label}
            </a>
          ))}
        </nav>
        <div className="mt-4 flex items-center gap-3">
          <ThemeToggle />
          <a href="/#contact" onClick={() => setMenuOpen(false)} className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-kinu-red text-xs font-bold uppercase tracking-[0.1em] text-primary-foreground">
            Free Trial <ArrowUpRight className="size-4" />
          </a>
        </div>
      </div>
    </header>
  );
}
