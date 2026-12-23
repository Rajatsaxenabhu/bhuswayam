"use client";

import { CalendarClock } from "lucide-react";
import { useSyncExternalStore } from "react";

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
  second: "2-digit",
});

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 1000);
  return () => clearInterval(timer);
}

function getSnapshot() {
  return Math.floor(Date.now() / 1000) * 1000;
}

function getServerSnapshot() {
  return 0;
}

export function DateTimeCard() {
  const now = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const ready = now !== 0;
  const date = new Date(now);

  return (
    <div
      role="timer"
      aria-label="Current date and time"
      className="hidden items-center gap-3 rounded-xl border border-border bg-card/70 py-1.5 pr-4 pl-1.5 shadow-xs backdrop-blur md:flex"
    >
      <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <CalendarClock className="size-5" />
      </span>
      <div className="flex min-w-24 flex-col leading-tight">
        <span className="text-sm font-semibold tabular-nums">
          {ready ? timeFormat.format(date) : "\u00a0"}
        </span>
        <span className="hidden text-xs text-muted-foreground lg:block">
          {ready ? dateFormat.format(date) : "\u00a0"}
        </span>
      </div>
    </div>
  );
}
