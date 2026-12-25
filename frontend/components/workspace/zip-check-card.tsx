"use client";

import { ChevronDown, FileSearch, Loader, RefreshCw, ShieldCheck, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { LoadingOverlay } from "@/components/loading-overlay";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CardHeading } from "@/components/workspace/card-heading";
import { zipHasIssues, ZipReport, zipSummary } from "@/components/workspace/zip-report";
import { cn } from "@/lib/utils";
import type { ZipValidationReport } from "@/services/workspace";

interface ZipCheckCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  validatingTitle: string;
  validatingDescription: string;
  noun: string;
  uploaded: boolean;
  busy: boolean;
  result: { report: ZipValidationReport } | null;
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
  noun,
  uploaded,
  busy,
  result,
  validating,
  onValidate,
  onReplace,
}: ZipCheckCardProps) {
  const replaceRef = useRef<HTMLInputElement>(null);
  const [hiddenResult, setHiddenResult] = useState<{ report: ZipValidationReport } | null>(null);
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
            <Badge
              variant={!result ? "secondary" : zipHasIssues(result.report) ? "destructive" : "default"}
            >
              {!result ? "Not validated" : zipHasIssues(result.report) ? "Needs attention" : "All matched"}
            </Badge>
          }
          description={result && !open ? zipSummary(result.report) : description}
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
            {result ? (
              <ZipReport report={result.report} noun={noun} />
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
