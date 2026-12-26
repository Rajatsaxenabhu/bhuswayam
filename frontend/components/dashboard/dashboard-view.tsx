"use client";

import { Briefcase, CircleAlert, GraduationCap, RefreshCw, Users, UserX } from "lucide-react";
import { useEffect, useState } from "react";

import { CountUp } from "@/components/dashboard/count-up";
import { ResultChart } from "@/components/dashboard/result-chart";
import { WorkspaceList } from "@/components/dashboard/workspace-list";
import { TaskLockOverlay } from "@/components/task-lock-overlay";
import { Button } from "@/components/ui/button";
import { getUploadErrorMessage } from "@/services/chunk-upload";
import { getDashboard, type Dashboard } from "@/services/workspace";

export function DashboardView() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getDashboard(controller.signal)
      .then(setData)
      .catch((err) => {
        if (!controller.signal.aborted) setError(getUploadErrorMessage(err));
      });
    return () => controller.abort();
  }, [attempt]);

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/30 p-6">
        <p className="flex items-center gap-2 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" />
          {error}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setError(null);
            setAttempt((value) => value + 1);
          }}
        >
          <RefreshCw />
          Try again
        </Button>
      </div>
    );
  }

  if (!data) {
    const block = "animate-pulse rounded-2xl border border-border bg-card/70 motion-reduce:animate-none";
    return (
      <div role="status" className="flex flex-col gap-6">
        <span className="sr-only">Loading dashboard…</span>
        <div className={`${block} h-36`} />
        <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
          <div className={`${block} h-96`} />
          <div className={`${block} h-96`} />
        </div>
      </div>
    );
  }

  const share = (value: number) =>
    data.students ? `${((value / data.students) * 100).toFixed(1)}%` : "0%";
  const stats = [
    { label: "Students", value: data.students, note: "Across all workspaces", icon: Users },
    { label: "Passed", value: data.passed, note: `${share(data.passed)} of students`, icon: GraduationCap },
    { label: "Failed / absent", value: data.failed, note: `${share(data.failed)} of students`, icon: UserX },
    { label: "Workspaces", value: data.workspaces.length, note: "Created so far", icon: Briefcase },
  ];
  const results = [
    { label: "Gold", value: data.gold, dot: "bg-[#c98500]", stroke: "stroke-[#c98500]" },
    { label: "Silver", value: data.silver, dot: "bg-[#5f7fbf]", stroke: "stroke-[#5f7fbf]" },
    { label: "Bronze", value: data.bronze, dot: "bg-[#9a4f24]", stroke: "stroke-[#9a4f24]" },
    {
      label: "Passed, no medal",
      value: Math.max(data.passed - data.gold - data.silver - data.bronze, 0),
      dot: "bg-[#0f9b8e]",
      stroke: "stroke-[#0f9b8e]",
    },
    { label: "Failed / absent", value: data.failed, dot: "bg-[#d03b3b]", stroke: "stroke-[#d03b3b]" },
  ];

  return (
    <>
      <TaskLockOverlay workspaceIds={data.workspaces.map((workspace) => workspace.id)} />
      <section
        aria-label="Summary"
        className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4"
      >
        {stats.map(({ label, value, note, icon: Icon }, index) => (
          <div
            key={label}
            className="group relative bg-card p-6 transition-colors animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 hover:bg-[color-mix(in_oklch,var(--card),var(--primary)_5%)] motion-reduce:animate-none"
            style={{ animationDelay: `${index * 90}ms` }}
          >
            <span
              aria-hidden
              className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-linear-to-r from-primary to-amber-400 transition-transform duration-500 group-hover:scale-x-100 motion-reduce:transition-none"
            />
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{label}</p>
              <span className="flex size-9 items-center justify-center rounded-full border border-dashed border-primary/40 text-primary transition-transform duration-300 group-hover:rotate-12 motion-reduce:transform-none">
                <Icon className="size-4" />
              </span>
            </div>
            <p className="pt-3 text-4xl font-semibold tracking-tight tabular-nums">
              <CountUp value={value} />
            </p>
            <p className="pt-1 text-xs text-muted-foreground">{note}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 animate-in fade-in slide-in-from-bottom-4 fill-mode-both delay-200 duration-500 motion-reduce:animate-none xl:grid-cols-[1fr_22rem]">
        <WorkspaceList workspaces={data.workspaces} />
        <ResultChart slices={results} total={data.students} />
      </div>
    </>
  );
}
