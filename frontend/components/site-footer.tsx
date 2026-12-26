import Image from "next/image";

import { FRAME } from "@/lib/layout";
import { cn } from "@/lib/utils";

export function SiteFooter() {
  return (
    <footer className="relative border-t border-border bg-background/70 backdrop-blur-md">
      <div
        aria-hidden
        className="absolute inset-x-0 -top-px h-px bg-linear-to-r from-transparent via-primary/60 to-transparent"
      />
      <div className={cn(FRAME, "flex flex-col items-center justify-between gap-3 py-3 sm:flex-row")}>
        <div className="flex items-center gap-3">
          <Image src="/images/bu_logo.png" alt="" width={250} height={363} className="h-10 w-auto" />
          <div className="leading-tight">
            <p className="text-base font-semibold tracking-tight">Banaras Hindu University</p>
            <p className="text-xs text-muted-foreground">Certificate generation portal</p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">© Banaras Hindu University</p>
      </div>
    </footer>
  );
}
