import { useRef, useState, type MouseEvent, type ReactNode } from "react";
import { business, whatsappLink } from "@/config/business";
import { cn } from "@/lib/utils";

const IMPACT_AT_MS = 200;
const TOTAL_MS = 400;

function runAction(href: string, external: boolean) {
  if (external) {
    window.open(href, "_blank", "noopener,noreferrer");
    return;
  }
  const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
  const onHome = window.location.pathname === "/";
  const target = hash && onHome ? document.querySelector(hash) : null;
  if (target) {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    history.replaceState(null, "", hash);
  } else {
    window.location.assign(href);
  }
}

/** Boxing-glove punch: wind-up, punch, impact burst + shake (~400ms). Action fires at impact. */
export function ChatNowButton({ className, children = "Chat now" }: { className?: string; children?: ReactNode }) {
  const [playing, setPlaying] = useState(false);
  const busy = useRef(false);
  const wa = whatsappLink(business.whatsappNumber);
  const href = wa ?? "/#contact";
  const external = Boolean(wa);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    if (busy.current) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      runAction(href, external);
      return;
    }
    busy.current = true;
    setPlaying(true);
    window.setTimeout(() => runAction(href, external), IMPACT_AT_MS);
    window.setTimeout(() => { setPlaying(false); busy.current = false; }, TOTAL_MS);
  }

  return (
    <a
      href={href}
      onClick={handleClick}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      aria-label={external ? "Chat now on WhatsApp" : "Chat now — go to the free trial form"}
      className={cn("kinu-chat-now group", playing && "is-punching", className)}
    >
      <span className="kinu-punch-stage" aria-hidden="true">
        <svg className="kinu-glove" viewBox="0 0 32 32" width="22" height="22" focusable="false">
          <path className="kinu-glove-cuff" d="M4 12.5c0-1 .8-1.8 1.8-1.8H9v10.6H5.8c-1 0-1.8-.8-1.8-1.8z" />
          <path className="kinu-glove-body" d="M9 9.2c0-2.3 1.9-4.2 4.2-4.2h7.3c4.8 0 8.5 3.8 8.5 8.6v3.1c0 4.8-3.8 8.3-8.6 8.3h-7.3C10.8 25 9 23.1 9 20.8z" />
          <path className="kinu-glove-thumb" d="M13.5 16.4c0-1.6 1.3-2.9 2.9-2.9h4.3c1.2 0 2.1.9 2.1 2.1s-.9 2.1-2.1 2.1h-4.1" fill="none" strokeWidth="1.6" strokeLinecap="round" />
          <path className="kinu-glove-lace" d="M9 12.4h-3.4M9 15.8h-3.4M9 19.2h-3.4" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
        <span className="kinu-burst-ring" />
        <span className="kinu-burst-lines">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => <i key={angle} style={{ transform: `rotate(${angle}deg)` }} />)}
        </span>
      </span>
      <span className="relative">{children}</span>
    </a>
  );
}
