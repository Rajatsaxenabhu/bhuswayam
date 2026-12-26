"use client";

import { useEffect, useState } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface ResultSlice {
  label: string;
  value: number;
  dot: string;
  stroke: string;
}

export function ResultChart({ slices, total }: { slices: ResultSlice[]; total: number }) {
  const [active, setActive] = useState<string | null>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const percent = (value: number) => (total ? (value / total) * 100 : 0);
  const selected = slices.find((slice) => slice.label === active);

  return (
    <Card className="rounded-2xl bg-card/80 backdrop-blur">
      <CardHeader className="border-b border-border">
        <CardTitle>Result distribution</CardTitle>
        <CardDescription>Point at a result to highlight it.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-6 py-2">
        <div className="relative size-52">
          <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r="50" fill="none" strokeWidth="12" className="stroke-muted" />
            {slices.map((slice, index) => {
              if (!slice.value) return null;
              const size = percent(slice.value);
              const offset = percent(slices.slice(0, index).reduce((sum, item) => sum + item.value, 0));
              return (
                <circle
                  key={slice.label}
                  cx="60"
                  cy="60"
                  r="50"
                  fill="none"
                  pathLength={100}
                  strokeWidth={active === slice.label ? 17 : 12}
                  strokeDasharray={`${drawn ? Math.max(size - 0.6, 0.4) : 0} 100`}
                  strokeDashoffset={-offset}
                  onPointerEnter={() => setActive(slice.label)}
                  onPointerLeave={() => setActive(null)}
                  className={cn(
                    "transition-all duration-700 ease-out motion-reduce:transition-none",
                    slice.stroke,
                    active && active !== slice.label && "opacity-30",
                  )}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-3xl font-semibold tracking-tight tabular-nums">
              {(selected?.value ?? total).toLocaleString()}
            </span>
            <span className="max-w-28 text-xs text-muted-foreground">
              {selected?.label ?? "Students"}
            </span>
          </div>
        </div>

        <ul className="flex w-full flex-col gap-1">
          {slices.map((slice) => (
            <li
              key={slice.label}
              onPointerEnter={() => setActive(slice.label)}
              onPointerLeave={() => setActive(null)}
              className={cn(
                "flex items-center gap-3 rounded-lg border border-transparent px-3 py-2 transition-colors",
                active === slice.label && "border-border bg-muted/60",
              )}
            >
              <span className={cn("size-2.5 shrink-0 rounded-full", slice.dot)} />
              <span className="flex-1 truncate text-muted-foreground">{slice.label}</span>
              <span className="font-semibold tabular-nums">{slice.value.toLocaleString()}</span>
              <span className="w-12 text-right text-xs text-muted-foreground tabular-nums">
                {percent(slice.value).toFixed(1)}%
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
