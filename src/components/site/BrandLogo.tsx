import logo from "@/assets/keeayo-logo.png.asset.json";
import { cn } from "@/lib/utils";

export function BrandLogo({ className, size = 40 }: { className?: string; size?: number }) {
  return <img src={logo.url} alt="" width={size} height={size} className={cn("shrink-0 rounded-full", className)} style={{ width: size, height: size }} />;
}

export const brandLogoUrl = logo.url;
