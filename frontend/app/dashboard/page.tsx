import { Award, CircleAlert, Clock, FileCheck2, Inbox, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Dashboard | BHU Certificates" };

const STATS = [
  { label: "Total certificates", value: 0, icon: Award, tint: "bg-primary/10 text-primary" },
  {
    label: "Generated",
    value: 0,
    icon: FileCheck2,
    tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    label: "Pending",
    value: 0,
    icon: Clock,
    tint: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    label: "Failed",
    value: 0,
    icon: CircleAlert,
    tint: "bg-red-500/10 text-red-600 dark:text-red-400",
  },
];

export default function DashboardPage() {
  return (
    <main className="flex w-full flex-1 flex-col gap-8 py-8 animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
      <PageHeader
        title="Dashboard"
        description="Overview of certificate generation."
        actions={
          <Link href="/workspace" className={buttonVariants()}>
            <Plus />
            New workspace
          </Link>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STATS.map(({ label, value, icon: Icon, tint }) => (
          <Card key={label}>
            <CardHeader className="gap-3">
              <span className={cn("flex size-10 items-center justify-center rounded-lg", tint)}>
                <Icon className="size-5" />
              </span>
              <div>
                <CardDescription>{label}</CardDescription>
                <CardTitle className="pt-1 text-3xl tabular-nums">{value}</CardTitle>
              </div>
            </CardHeader>
          </Card>
        ))}
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Recent certificates</CardTitle>
          <CardDescription>The latest certificate requests.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed border-border p-8">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Inbox className="size-6" />
            </span>
            <div>
              <p className="font-medium">No certificates yet</p>
              <p className="text-sm text-muted-foreground">
                Create a workspace and upload its files to get started.
              </p>
            </div>
            <Link href="/workspace" className={buttonVariants({ variant: "outline" })}>
              Create workspace
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
