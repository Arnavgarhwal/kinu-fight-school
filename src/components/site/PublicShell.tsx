import type { ReactNode } from "react";
import { ChatNowButton } from "@/components/site/ChatNowButton";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <a href="#main" className="kinu-skip-link">Skip to content</a>
      <SiteHeader />
      <main id="main">{children}</main>
      <SiteFooter />
      <ChatNowButton className="fixed bottom-5 right-5 z-40 sm:bottom-7 sm:right-7" />
    </div>
  );
}
