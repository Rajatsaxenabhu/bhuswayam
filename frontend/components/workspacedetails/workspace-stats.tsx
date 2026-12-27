import { Popover } from "@base-ui/react/popover";
import { Award, BookOpen, Building2, ChevronDown, Clock, type LucideIcon } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { FilterOption, WorkspaceFilterOptions } from "@/services/workspace";

const NOT_PASSED = ["fail", "failed", "absent"];
const SEARCH_FROM = 8;
const RESULT_DOTS: Record<string, string> = {
  gold: "bg-yellow-500",
  silver: "bg-slate-400",
  bronze: "bg-orange-700",
  pass: "bg-emerald-500",
  fail: "bg-red-500",
  failed: "bg-red-500",
  absent: "bg-red-300",
};

const percent = (count: number, total: number) => `${((count / total) * 100).toFixed(1)}%`;
const byCount = (options: FilterOption[]) => [...options].sort((a, b) => b.count - a.count);
const resultDot = (value: string) => RESULT_DOTS[value.trim().toLowerCase()] ?? "bg-primary";

interface BreakdownProps {
  title: string;
  icon: LucideIcon;
  headline: string;
  note: string;
  options: FilterOption[];
  total: number;
  format?: (value: string) => string;
  dot?: (value: string) => string;
}

function Breakdown({ title, icon: Icon, headline, note, options, total, format = (value) => value, dot }: BreakdownProps) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const visible = options.filter((item) => format(item.value).toLowerCase().includes(needle));

  return (
    <Popover.Root onOpenChange={() => setQuery("")}>
      <Popover.Trigger
        openOnHover
        delay={100}
        className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-sm transition-all outline-none hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 data-popup-open:border-primary/50 data-popup-open:shadow-md motion-reduce:transform-none"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-data-popup-open:bg-primary group-data-popup-open:text-primary-foreground">
          <Icon className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs font-medium text-muted-foreground">{title}</span>
          <span className="truncate font-semibold">{headline}</span>
          <span className="truncate text-xs text-muted-foreground">{note}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-data-popup-open:rotate-180" />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="start" className="z-50">
          <Popover.Popup className="w-96 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-xl outline-none data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-top-1">
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <Popover.Title className="text-sm font-semibold">{title}</Popover.Title>
              <Badge variant="secondary" className="tabular-nums">{options.length.toLocaleString()}</Badge>
            </div>
            {options.length > SEARCH_FROM && (
              <div className="px-3 pt-3">
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`Search ${title.toLowerCase()}`}
                  aria-label={`Search ${title.toLowerCase()}`}
                />
              </div>
            )}
            <ul className="flex max-h-80 flex-col overflow-y-auto p-2 [scrollbar-width:thin]">
              {visible.map(({ value, count }) => (
                <li key={value} className="flex flex-col gap-1.5 rounded-lg px-2 py-2 transition-colors hover:bg-muted">
                  <div className="flex items-start gap-2.5 text-sm">
                    {dot && <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${dot(value)}`} />}
                    <span className="min-w-0 flex-1 break-words">{format(value)}</span>
                    <span className="font-semibold tabular-nums">{count.toLocaleString()}</span>
                    <span className="w-12 text-right text-xs leading-5 text-muted-foreground tabular-nums">{percent(count, total)}</span>
                  </div>
                  <div aria-hidden className="h-1 overflow-hidden rounded-full bg-muted-foreground/15">
                    <div className={`h-full rounded-full ${dot ? dot(value) : "bg-primary"}`} style={{ width: percent(count, total) }} />
                  </div>
                </li>
              ))}
              {visible.length === 0 && <li className="px-2 py-6 text-center text-sm text-muted-foreground">No matches</li>}
            </ul>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function WorkspaceStats({ options }: { options: WorkspaceFilterOptions }) {
  const total = options.Medal.reduce((sum, item) => sum + item.count, 0);
  if (!total) return null;

  const failed = options.Medal.filter((item) => NOT_PASSED.includes(item.value.trim().toLowerCase())).reduce(
    (sum, item) => sum + item.count,
    0,
  );
  const summary = [
    { label: "Students", value: total, note: "In this workspace" },
    { label: "Passed", value: total - failed, note: `${percent(total - failed, total)} of students` },
    { label: "Failed / absent", value: failed, note: `${percent(failed, total)} of students` },
    { label: "Courses", value: options.Course_Name.length, note: "Different courses" },
  ];

  const results = byCount(options.Medal);
  const institutes = byCount(options.Institue_Name);
  const courses = byCount(options.Course_Name);
  const [length] = byCount(options.Week);
  const share = (item: FilterOption) => `${item.count.toLocaleString()} students · ${percent(item.count, total)}`;

  return (
    <section aria-label="Workspace statistics" className="flex flex-col gap-4">
      <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        {summary.map(({ label, value, note }) => (
          <div key={label} className="bg-card px-5 py-4">
            <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{label}</p>
            <p className="pt-1 text-3xl font-semibold tracking-tight tabular-nums">{value.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">{note}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {results[0] && (
          <Breakdown title="Results" icon={Award} headline={`Most: ${results[0].value}`} note={share(results[0])} options={results} total={total} dot={resultDot} />
        )}
        {institutes[0] && (
          <Breakdown title="Institutes" icon={Building2} headline={institutes[0].value} note={share(institutes[0])} options={institutes} total={total} />
        )}
        {length && (
          <Breakdown title="Course length" icon={Clock} headline={`Most: ${length.value} weeks`} note={share(length)} options={options.Week} total={total} format={(value) => `${value} weeks`} />
        )}
        {courses[0] && (
          <Breakdown title="Courses" icon={BookOpen} headline={courses[0].value} note={share(courses[0])} options={courses} total={total} />
        )}
      </div>
    </section>
  );
}
