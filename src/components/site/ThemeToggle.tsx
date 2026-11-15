import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { applyTheme, currentTheme, type Theme } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => setTheme(currentTheme()), []);

  const next: Theme = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      onClick={() => { applyTheme(next); setTheme(next); }}
      aria-label={theme ? `Switch to ${next} theme` : "Switch theme"}
      title={theme ? `Switch to ${next} theme` : "Switch theme"}
      className={cn("kinu-glass-control relative grid size-10 place-items-center rounded-full text-foreground outline-none transition-colors hover:text-kinu-gold focus-visible:ring-2 focus-visible:ring-ring", className)}
    >
      <Sun aria-hidden="true" className="kinu-theme-icon kinu-theme-icon-sun size-[18px]" />
      <Moon aria-hidden="true" className="kinu-theme-icon kinu-theme-icon-moon size-[18px]" />
    </button>
  );
}
