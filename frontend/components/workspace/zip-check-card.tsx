"use client";

import { ChevronDown, CircleCheck, FileSearch, Loader, RefreshCw, ShieldCheck, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { LoadingOverlay } from "@/components/loading-overlay";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CardHeading } from "@/components/workspace/card-heading";
import { Chips, StatTile } from "@/components/workspace/validation-report";
import { cn } from "@/lib/utils";

const MAX_CHIPS = 40;

function labelOf(key: string) {
  const text = key.replace(/[_-]+/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function ZipReport({ report }: { report: unknown }) {
  if (report === null || report === undefined || report === "") {
    return (
      <div role="status" className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
        <CircleCheck className="size-4 shrink-0" />
        Validation finished.
      </div>
    );
  }

  if (typeof report !== "object") {
    return <p className="rounded-xl border border-border p-4 text-sm">{String(report)}</p>;
  }

  if (Array.isArray(report)) {
    return <ZipList label="Files" items={report.map(String)} />;
  }

  const entries = Object.entries(report as Record<string, unknown>);
  const numbers = entries.filter(([, value]) => typeof value === "number") as [string, number][];
  const lists = entries.filter(([, value]) => Array.isArray(value)) as [string, unknown[]][];
  const groups = entries.filter(
    ([, value]) => value !== null && typeof value === "object" && !Array.isArray(value),
  ) as [string, Record<string, unknown>][];
  const texts = entries.filter(
    ([, value]) => value === null || ["string", "boolean"].includes(typeof value),
  );

  return (
    <div className="flex flex-col gap-4">
      {numbers.length > 0 && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {numbers.map(([key, value]) => (
            <StatTile key={key} label={labelOf(key)} value={value} tone="neutral" />
          ))}
        </div>
      )}

      {texts.length > 0 && (
        <dl className="divide-y divide-border rounded-xl border border-border text-sm">
          {texts.map(([key, value]) => (
            <div key={key} className="flex items-center justify-between gap-3 px-4 py-2">
              <dt className="text-muted-foreground">{labelOf(key)}</dt>
              <dd className="font-medium">{value === null ? "—" : String(value)}</dd>
            </div>
          ))}
        </dl>
      )}

      {(groups.length > 0 || lists.length > 0) && (
        <div className="grid items-start gap-3 md:grid-cols-2">
          {groups.map(([key, value]) => (
            <div key={key} className="flex flex-col gap-2 rounded-xl border border-border p-4">
              <p className="text-sm font-medium">{labelOf(key)}</p>
              <ul className="flex flex-col divide-y divide-border rounded-lg border border-border text-sm">
                {Object.entries(value).map(([name, count]) => (
                  <li key={name} className="flex items-center justify-between gap-3 px-3 py-1.5">
                    <code className="truncate text-xs">{name}</code>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {typeof count === "number" ? count.toLocaleString() : String(count)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {lists.map(([key, value]) => (
            <ZipList key={key} label={labelOf(key)} items={value.map(String)} />
          ))}
        </div>
      )}
    </div>
  );
}

function ZipList({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
      <p className="text-sm font-medium">
        {label} <span className="font-normal text-muted-foreground tabular-nums">({items.length.toLocaleString()})</span>
      </p>
      {items.length ? (
        <>
          <Chips items={items.slice(0, MAX_CHIPS)} />
          {items.length > MAX_CHIPS && (
            <p className="text-xs text-muted-foreground">
              and {(items.length - MAX_CHIPS).toLocaleString()} more
            </p>
          )}
        </>
      ) : (
        <p className="text-xs text-muted-foreground">None</p>
      )}
    </div>
  );
}

interface ZipCheckCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  validatingTitle: string;
  validatingDescription: string;
  passedText: string;
  uploaded: boolean;
  busy: boolean;
  result: { report: unknown } | null;
  validating: boolean;
  onValidate: () => void;
  onReplace: (file: File) => void;
}

export function ZipCheckCard({
  title,
  description,
  icon,
  validatingTitle,
  validatingDescription,
  passedText,
  uploaded,
  busy,
  result,
  validating,
  onValidate,
  onReplace,
}: ZipCheckCardProps) {
  const replaceRef = useRef<HTMLInputElement>(null);
  const [hiddenResult, setHiddenResult] = useState<{ report: unknown } | null>(null);
  const validated = result !== null;
  const open = !result || hiddenResult !== result;
  const disabled = validating || busy;

  function pickReplacement(next: File | undefined) {
    if (!next) return;
    if (!next.name.toLowerCase().endsWith(".zip")) {
      toast.error("Please choose a .zip file.");
      return;
    }
    onReplace(next);
  }

  return (
    <Card className="gap-0 rounded-2xl py-0 ring-0 border border-neutral-300 shadow-sm dark:border-neutral-700">
      <Collapsible open={open} onOpenChange={(next) => setHiddenResult(next ? null : result)}>
        <CardHeading
          icon={icon}
          title={title}
          badge={
            <Badge variant={validated ? "default" : "secondary"}>
              {validated ? "Validated" : "Not validated"}
            </Badge>
          }
          description={validated && !open ? passedText : description}
          action={
            validated && (
              <CollapsibleTrigger render={<Button type="button" variant="outline" size="sm" />}>
                <ChevronDown className={cn("transition-transform duration-200", open && "rotate-180")} />
                {open ? "Hide details" : "Show details"}
              </CollapsibleTrigger>
            )
          }
        />

        <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0 motion-reduce:transition-none">
          <div className="border-t border-border px-6 py-6">
            {validated ? (
              <ZipReport report={result?.report} />
            ) : (
              <div className="flex min-h-32 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border p-6 text-center">
                <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <FileSearch className="size-5" />
                </span>
                <p className="max-w-sm text-sm text-muted-foreground">
                  ZIP uploaded. Validate it to check the files inside.
                </p>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {uploaded && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border px-6 py-4">
          <Button
            type="button"
            size="lg"
            className="h-10 px-5"
            variant={validated ? "outline" : "default"}
            disabled={disabled}
            onClick={onValidate}
          >
            {validating ? <Loader className="animate-spin" /> : <ShieldCheck />}
            {validating ? "Validating…" : validated ? "Validate again" : "Validate"}
          </Button>
          <Button
            type="button"
            size="lg"
            className="h-10 px-5"
            variant="outline"
            disabled={disabled}
            onClick={() => replaceRef.current?.click()}
          >
            <RefreshCw />
            Replace ZIP
          </Button>
          <input
            ref={replaceRef}
            type="file"
            accept=".zip"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              pickReplacement(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      )}

      <LoadingOverlay open={validating} icon={icon} title={validatingTitle} description={validatingDescription} />
    </Card>
  );
}
