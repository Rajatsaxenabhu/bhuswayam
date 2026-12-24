import { CircleAlert, CircleCheck, Columns3, Copy, TableProperties, TriangleAlert, Users, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CsvValidationReport } from "@/services/workspace";

export function reportHasErrors(report: CsvValidationReport): boolean {
  return Boolean(
    report.missing_columns?.length ||
      report.duplicate_columns?.length ||
      report.invalid_rows > 0 ||
      report.total_rows === 0,
  );
}

export function StatTile({ label, value, tone }: { label: string; value: number; tone: "neutral" | "good" | "bad" }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border bg-background/60 p-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-2xl font-semibold tabular-nums",
          tone === "good" && "text-emerald-600 dark:text-emerald-400",
          tone === "bad" && "text-amber-600 dark:text-amber-400",
        )}
      >
        {value.toLocaleString()}
      </span>
    </div>
  );
}

function Issue({
  icon: Icon,
  tone,
  title,
  hint,
  children,
}: {
  icon: LucideIcon;
  tone: "error" | "warning";
  title: string;
  hint: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-border p-4">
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
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Chips({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <code key={item} className="rounded-md bg-muted px-2 py-0.5 text-xs">
          {item}
        </code>
      ))}
    </div>
  );
}

export function ValidationReport({ report }: { report: CsvValidationReport }) {
  const validPercent = report.total_rows
    ? Math.round((report.valid_rows / report.total_rows) * 100)
    : 0;
  const emptyEntries = Object.entries(report.empty_counts ?? {}).sort((a, b) => b[1] - a[1]);
  const duplicateRows = report.duplicate_rows ?? 0;
  const ok = !reportHasErrors(report);

  return (
    <div className="flex flex-col gap-4">
      {ok ? (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
          <CircleCheck className="size-4 shrink-0" />
          The file matches the sample format and every row is complete.
        </div>
      ) : (
        <div role="alert" className="flex items-center gap-2 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" />
          {report.total_rows === 0
            ? "The file has no rows."
            : "The file needs fixes. Correct it and replace the file."}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Total rows" value={report.total_rows} tone="neutral" />
        <StatTile label="Valid rows" value={report.valid_rows} tone="good" />
        <StatTile label="Invalid rows" value={report.invalid_rows} tone={report.invalid_rows ? "bad" : "neutral"} />
        <StatTile label="Duplicate rows" value={duplicateRows} tone={duplicateRows ? "bad" : "neutral"} />
      </div>

      {report.total_rows > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Valid rows</span>
            <span className="font-medium text-foreground tabular-nums">{validPercent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${validPercent}%` }} />
          </div>
        </div>
      )}

      <div className="grid items-start gap-3 md:grid-cols-2">
        {report.missing_columns?.length ? (
          <Issue icon={Columns3} tone="error" title="Missing columns" hint="Add these columns, as in the sample CSV.">
            <Chips items={report.missing_columns} />
          </Issue>
        ) : null}

        {report.duplicate_columns?.length ? (
          <Issue icon={Copy} tone="error" title="Duplicate columns" hint="Each column name must appear once.">
            <Chips items={report.duplicate_columns} />
          </Issue>
        ) : null}

        {duplicateRows ? (
          <Issue
            icon={Users}
            tone="warning"
            title="Duplicate students"
            hint="These rows share the same AppNo and RollNo. All of them are invalid until the repeats are removed."
          >
            <p className="text-sm">
              <span className="font-semibold tabular-nums">{duplicateRows.toLocaleString()}</span>{" "}
              {duplicateRows === 1 ? "row" : "rows"} with a repeated AppNo + RollNo
            </p>
          </Issue>
        ) : null}

        {emptyEntries.length ? (
          <Issue icon={TableProperties} tone="warning" title="Empty cells" hint="A row with any empty cell is invalid.">
            <ul className="flex max-h-64 flex-col divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
              {emptyEntries.map(([column, count]) => (
                <li key={column} className="flex items-center justify-between gap-3 px-3 py-1.5">
                  <code className="truncate text-xs">{column}</code>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {count.toLocaleString()} empty
                  </span>
                </li>
              ))}
            </ul>
          </Issue>
        ) : null}

        {report.extra_columns?.length ? (
          <Issue icon={TriangleAlert} tone="warning" title="Extra columns" hint="These are not in the sample CSV and are ignored.">
            <Chips items={report.extra_columns} />
          </Issue>
        ) : null}
      </div>

      {report.invalid_rows > 0 && emptyEntries.length > 0 && duplicateRows > 0 && (
        <p className="text-xs text-muted-foreground">
          A row can have empty cells and also be a duplicate, so the issue counts may add up to more
          than the invalid rows.
        </p>
      )}
    </div>
  );
}
