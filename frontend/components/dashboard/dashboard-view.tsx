"use client";

import { Briefcase, CircleAlert, GraduationCap, RefreshCw, Users, UserX } from "lucide-react";
import { useEffect, useState } from "react";

import { WorkspaceList } from "@/components/dashboard/workspace-list";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { getUploadErrorMessage } from "@/services/chunk-upload";
import { cn } from "@/lib/utils";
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
    return (
      <div role="status" className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
        <Spinner />
        Loading dashboard…
      </div>
    );
  }

  const share = (value: number) =>
    data.students ? `${((value / data.students) * 100).toFixed(1)}%` : "0%";
  const stats = [
    { label: "Students", value: data.students.toLocaleString(), note: "Across all workspaces", icon: Users },
    { label: "Passed", value: data.passed.toLocaleString(), note: `${share(data.passed)} of students`, icon: GraduationCap },
    { label: "Failed / absent", value: data.failed.toLocaleString(), note: `${share(data.failed)} of students`, icon: UserX },
    { label: "Workspaces", value: data.workspaces.length.toLocaleString(), note: "Created so far", icon: Briefcase },
  ];
  const results = [
    { label: "Gold", value: data.gold, color: "bg-[#c98500]" },
    { label: "Silver", value: data.silver, color: "bg-[#5f7fbf]" },
    { label: "Bronze", value: data.bronze, color: "bg-[#9a4f24]" },
    { label: "Passed, no medal", value: Math.max(data.passed - data.gold - data.silver - data.bronze, 0), color: "bg-[#0f9b8e]" },
    { label: "Failed / absent", value: data.failed, color: "bg-[#d03b3b]" },
  ];

  return (
    <>
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, note, icon: Icon }) => (
          <Card key={label} className="rounded-2xl">
            <CardHeader>
              <CardDescription>{label}</CardDescription>
              <CardTitle className="text-3xl font-semibold tracking-tight">{value}</CardTitle>
              <CardAction>
                <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted/50">
                  <Icon className="size-4" />
                </span>
              </CardAction>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">{note}</CardContent>
          </Card>
        ))}
      </section>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle>Result distribution</CardTitle>
          <CardDescription>How all {data.students.toLocaleString()} students are split.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full bg-muted" aria-hidden>
            {results
              .filter((item) => item.value > 0)
              .map((item) => (
                <div
                  key={item.label}
                  title={`${item.label}: ${item.value.toLocaleString()} (${share(item.value)})`}
                  className={cn("min-w-1 basis-0 transition-opacity hover:opacity-80", item.color)}
                  style={{ flexGrow: item.value }}
                />
              ))}
          </div>
          <dl className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {results.map((item) => (
              <div key={item.label} className="rounded-xl border border-border p-4">
                <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className={cn("size-2.5 shrink-0 rounded-full", item.color)} />
                  {item.label}
                </dt>
                <dd className="flex items-baseline justify-between gap-2 pt-2">
                  <span className="text-2xl font-semibold tracking-tight">{item.value.toLocaleString()}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">{share(item.value)}</span>
                </dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      <WorkspaceList workspaces={data.workspaces} />
    </>
  );
}
