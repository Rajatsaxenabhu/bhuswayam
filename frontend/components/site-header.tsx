"use client";

import { Briefcase, Home, LayoutDashboard } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { DateTimeCard } from "@/components/date-time-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { FRAME } from "@/lib/layout";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workspace", label: "Workspace", icon: Briefcase },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  const activeIndex = NAV_ITEMS.findIndex(({ href }) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href),
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/70 backdrop-blur-md">
      <div className={cn(FRAME, "grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4")}>
        <Link
          href="/"
          className="flex items-center gap-2.5 justify-self-start"
          aria-label="BHU Certificates home"
        >
          <Image
            src="/images/bu_logo.png"
            alt="Banaras Hindu University emblem"
            width={250}
            height={363}
            priority
            className="h-10 w-auto lg:hidden"
          />
          <Image
            src="/images/bhu_wide_logo.jpeg"
            alt="Banaras Hindu University"
            width={781}
            height={214}
            priority
            className="hidden h-11 w-auto rounded-md bg-white px-1.5 py-0.5 lg:block"
          />
        </Link>

        <nav
          aria-label="Main"
          className="relative grid grid-cols-3 rounded-full border border-border bg-muted/60 p-1"
        >
          <span
            aria-hidden
            className={cn(
              "absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full border border-border bg-card shadow-sm transition-all duration-300 ease-out motion-reduce:transition-none",
              activeIndex < 0 && "opacity-0",
            )}
            style={{ transform: `translateX(${Math.max(activeIndex, 0) * 100}%)` }}
          />
          {NAV_ITEMS.map(({ href, label, icon: Icon }, index) => (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={index === activeIndex ? "page" : undefined}
              className={cn(
                "relative flex h-8 items-center justify-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-4",
                index === activeIndex && "text-primary hover:text-primary",
              )}
            >
              <Icon className="size-4" />
              <span className="hidden sm:inline">{label}</span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 justify-self-end">
          <DateTimeCard />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
