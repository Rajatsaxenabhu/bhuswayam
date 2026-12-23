import { ArrowRight, LayoutDashboard, QrCode } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { MouseSpotlight } from "@/components/mouse-spotlight";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function HomePage() {
  return (
    <main className="flex w-full flex-1 flex-col justify-center py-10 animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
      <MouseSpotlight />
      <section className="relative grid items-center gap-12 py-6 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 left-1/4 -z-10 size-96 rounded-full bg-primary/20 blur-3xl"
        />

        <div className="flex max-w-3xl flex-col items-start gap-8">
          <Badge
            variant="outline"
            className="h-auto gap-2.5 bg-background/60 px-4 py-2 text-base backdrop-blur"
          >
            <span className="size-2 rounded-full bg-primary" />
            Banaras Hindu University
          </Badge>
          <h1 className="text-5xl font-semibold tracking-tight text-balance sm:text-6xl xl:text-7xl">
            Certificates, generated{" "}
            <span className="bg-linear-to-r from-primary to-violet-500 bg-clip-text text-transparent">
              without the paperwork.
            </span>
          </h1>
          <p className="max-w-2xl text-xl text-pretty text-muted-foreground sm:text-2xl sm:leading-9">
            Create a workspace, upload the student files, and keep track of every
            certificate from one simple dashboard.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/workspace"
              className={cn(buttonVariants({ size: "lg" }), "h-12 gap-2 px-6 text-base hover:bg-primary")}
            >
              Open workspace
              <ArrowRight className="size-5" />
            </Link>
            <Link
              href="/dashboard"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-12 gap-2 bg-background/60 px-6 text-base backdrop-blur hover:bg-background/60 dark:hover:bg-input/30",
              )}
            >
              <LayoutDashboard className="size-5" />
              View dashboard
            </Link>
          </div>
        </div>

        <div className="relative w-full max-w-xl lg:justify-self-end" aria-hidden="true">
          <Card className="w-full max-w-xl rotate-2 shadow-2xl shadow-primary/15 transition-transform duration-300 hover:-translate-y-1 hover:rotate-0">
            <CardHeader className="gap-6 p-8">
              <div className="flex items-center gap-5">
                <Image
                  src="/images/bu_logo.png"
                  alt=""
                  width={250}
                  height={363}
                  className="h-24 w-auto"
                />
                <div>
                  <p className="text-sm tracking-widest text-muted-foreground uppercase">
                    Banaras Hindu University
                  </p>
                  <p className="text-3xl font-semibold">Certificate</p>
                </div>
              </div>
              <div className="flex flex-col gap-3 pt-3">
                <div className="h-3 w-full rounded-full bg-muted" />
                <div className="h-3 w-11/12 rounded-full bg-muted" />
                <div className="h-3 w-2/3 rounded-full bg-muted" />
              </div>
              <div className="flex items-end justify-between pt-10">
                <div>
                  <div className="h-px w-40 bg-foreground/30" />
                  <p className="pt-2 text-sm text-muted-foreground">Authorised signatory</p>
                </div>
                <QrCode className="size-20 text-muted-foreground" strokeWidth={1.25} />
              </div>
            </CardHeader>
          </Card>
        </div>
      </section>
    </main>
  );
}
