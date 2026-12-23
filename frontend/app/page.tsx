import { FileCheck2, LayoutDashboard, PenLine, Zap } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: PenLine,
    title: "Create in the workspace",
    description:
      "Enter student details, pick a certificate type and preview it before generating.",
  },
  {
    icon: Zap,
    title: "Generate in one click",
    description: "No more preparing each certificate by hand.",
  },
  {
    icon: FileCheck2,
    title: "Track everything",
    description:
      "See generated, pending and failed certificates on the dashboard.",
  },
];

export default function HomePage() {
  return (
    <main className="flex w-full flex-1 flex-col gap-20 py-12 sm:py-20">
      <section className="grid items-center gap-12 lg:grid-cols-2">
        <div className="flex max-w-xl flex-col items-start gap-6">
          <Badge variant="secondary">Banaras Hindu University</Badge>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Certificates, generated without the paperwork.
          </h1>
          <p className="text-lg text-muted-foreground">
            Create, generate and track university certificates from one simple
            dashboard.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/workspace"
              className={cn(buttonVariants({ size: "lg" }), "px-4")}
            >
              <PenLine />
              Open workspace
            </Link>
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "px-4",
              )}
            >
              <LayoutDashboard />
              View dashboard
            </Link>
          </div>
        </div>

        {/* Static sample of what a generated certificate looks like. */}
        <Card className="max-w-md lg:justify-self-end" aria-hidden="true">
          <CardContent className="flex flex-col gap-4 px-6 py-4">
            <p className="text-xs tracking-widest text-muted-foreground uppercase">
              Banaras Hindu University
            </p>
            <p className="text-xl font-semibold">Bonafide Certificate</p>
            <div className="flex flex-col gap-2">
              <div className="h-2 w-full rounded-full bg-muted" />
              <div className="h-2 w-11/12 rounded-full bg-muted" />
              <div className="h-2 w-3/4 rounded-full bg-muted" />
            </div>
            <div className="mt-6 h-px w-32 bg-foreground/30" />
            <p className="text-xs text-muted-foreground">Authorised signatory</p>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-8 border-t pt-10 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, description }) => (
          <div key={title} className="flex flex-col items-start gap-2">
            <Icon className="size-5 text-primary" />
            <h2 className="font-medium">{title}</h2>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
