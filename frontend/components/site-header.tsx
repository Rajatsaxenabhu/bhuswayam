"use client";

import { Briefcase, Home, LayoutDashboard } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { DateTimeCard } from "@/components/date-time-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/workspace", label: "Workspace", icon: Briefcase },
] as const;

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="grid h-16 w-full grid-cols-[1fr_auto_1fr] items-center gap-4 px-[10%]">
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

        <nav aria-label="Main" className="flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  buttonVariants({ variant: "ghost" }),
                  "gap-1.5 hover:bg-transparent dark:hover:bg-transparent",
                  active &&
                    "bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary dark:hover:bg-primary/10",
                )}
              >
                <Icon />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-3 justify-self-end">
          <DateTimeCard />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
