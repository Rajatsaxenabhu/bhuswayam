"use client";

import { Check, CircleAlert, CircleCheck, Copy, FileQuestion, FileX2, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StatTile } from "@/components/workspace/validation-report";
import { cn } from "@/lib/utils";
import type { ZipValidationReport } from "@/services/workspace";

const MAX_ROWS = 200;
const SEARCH_FROM = 9;

export function zipHasIssues(report: ZipValidationReport): boolean {
  return report.missing.length > 0 || report.invalid > 0;
}

export function zipSummary(report: ZipValidationReport): string {
  const parts = [`${report.matched.toLocaleString()} of ${report.expected.toLocaleString()} matched`];
  if (report.missing.length) parts.push(`${report.missing.length.toLocaleString()} missing`);
  if (report.extra.length) parts.push(`${report.extra.length.toLocaleString()} extra`);
  return parts.join(" · ");
}

function FileList({
  title,
  hint,
  items,
  tone,
}: {
  title: string;
  hint: string;
  items: string[];
  tone: "error" | "warning";
}) {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const Icon = tone === "error" ? FileX2 : FileQuestion;
  const matches = items.filter((item) => item.toLowerCase().includes(query.trim().toLowerCase()));

  async function copy() {
    try {
      await navigator.clipboard.writeText(items.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Could not copy the list.");
    }
  }

  return (
    <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border">
      <div className="flex items-center gap-3 px-4 py-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            tone === "error"
              ? "bg-destructive/10 text-destructive"
              : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium">
            {title} <span className="text-muted-foreground tabular-nums">({items.length.toLocaleString()})</span>
          </p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={copy}>
          {copied ? <Check /> : <Copy />}
          {copied ? "Copied" : "Copy all"}
        </Button>
      </div>

      {items.length >= SEARCH_FROM && (
        <div className="relative border-t border-border px-3 py-2">
          <Search className="pointer-events-none absolute top-1/2 left-5.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search file names"
            aria-label={`Search ${title.toLowerCase()}`}
            className="h-8 pl-8"
          />
        </div>
      )}

      <ul className="max-h-56 divide-y divide-border overflow-y-auto border-t border-border">
        {matches.slice(0, MAX_ROWS).map((item) => (
          <li key={item} className="truncate px-4 py-1.5 font-mono text-xs" title={item}>
            {item}
          </li>
        ))}
        {matches.length === 0 && (
          <li className="px-4 py-3 text-xs text-muted-foreground">No file name matches your search.</li>
        )}
      </ul>

      {matches.length > MAX_ROWS && (
        <p className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          Showing {MAX_ROWS} of {matches.length.toLocaleString()}. Search or copy all to see the rest.
        </p>
      )}
    </div>
  );
}

export function ZipReport({ report, noun }: { report: ZipValidationReport; noun: string }) {
  const percent = report.expected ? Math.floor((report.matched / report.expected) * 100) : 0;
  const issues = zipHasIssues(report);
  const missing = report.missing.length;

  return (
    <div className="flex flex-col gap-4">
      <div
        role={issues ? "alert" : "status"}
        className={cn(
          "flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm",
          issues
            ? "bg-destructive/10 text-destructive"
            : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
        )}
      >
        {issues ? <CircleAlert className="size-4 shrink-0" /> : <CircleCheck className="size-4 shrink-0" />}
        {missing
          ? `${missing.toLocaleString()} ${noun}${missing === 1 ? " is" : "s are"} missing from the ZIP.`
          : report.invalid
            ? `Every ${noun} was found, but the ZIP has ${report.invalid.toLocaleString()} unsupported ${report.invalid === 1 ? "file" : "files"}.`
            : `Every ${noun} was found in the ZIP.`}
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            <span className="text-2xl font-semibold text-foreground tabular-nums">
              {report.matched.toLocaleString()}
            </span>{" "}
            of {report.expected.toLocaleString()} students matched
          </p>
          <span className="text-sm font-medium tabular-nums">{percent}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full transition-[width] duration-500", missing ? "bg-amber-500" : "bg-emerald-500")}
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Files in ZIP" value={report.total} tone="neutral" />
        <StatTile label="Missing" value={missing} tone={missing ? "bad" : "good"} />
        <StatTile label="Extra" value={report.extra.length} tone={report.extra.length ? "bad" : "neutral"} />
        <StatTile label="Unsupported" value={report.invalid} tone={report.invalid ? "bad" : "neutral"} />
      </div>

      {(missing > 0 || report.extra.length > 0) && (
        <div className="grid items-start gap-3 md:grid-cols-2">
          {missing > 0 && (
            <FileList tone="error" title="Missing files" hint="In the student data, not in the ZIP." items={report.missing} />
          )}
          {report.extra.length > 0 && (
            <FileList tone="warning" title="Extra files" hint="In the ZIP, no student uses them." items={report.extra} />
          )}
        </div>
      )}
    </div>
  );
}
