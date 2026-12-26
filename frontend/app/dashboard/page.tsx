import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DashboardView } from "@/components/dashboard/dashboard-view";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard | BHU Certificates" };

export default function DashboardPage() {
  return (
    <main className="flex w-full flex-1 flex-col gap-6 py-6 lg:py-8">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card/80 p-6 backdrop-blur animate-in fade-in slide-in-from-top-3 duration-500 motion-reduce:animate-none sm:p-8">
        <div
          aria-hidden
          className="absolute inset-y-0 right-0 w-2/3 bg-[repeating-radial-gradient(circle_at_100%_50%,color-mix(in_oklch,var(--primary)_22%,transparent)_0_1px,transparent_1px_18px)] mask-[linear-gradient(to_left,black,transparent)]"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-2 text-xs font-medium tracking-[0.2em] text-primary uppercase">
              <span className="h-px w-8 bg-primary" />
              Certificate office
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Dashboard</h1>
            <p className="text-muted-foreground">Students, results and workspaces at a glance.</p>
          </div>
          <Link
            href="/workspace"
            className={cn(
              buttonVariants(),
              "group/new h-10 gap-2 rounded-full px-5 shadow-lg shadow-primary/25 transition-all hover:-translate-y-0.5 hover:shadow-primary/40 motion-reduce:transform-none",
            )}
          >
            <Plus className="transition-transform duration-300 group-hover/new:rotate-90" />
            New workspace
          </Link>
        </div>
      </header>
      <DashboardView />
    </main>
  );
}
