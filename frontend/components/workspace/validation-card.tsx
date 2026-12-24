"use client";

import { ChevronDown, FileSearch, FileSpreadsheet, Loader, Lock, RefreshCw, ShieldCheck } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { LoadingOverlay } from "@/components/loading-overlay";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { CardHeading } from "@/components/workspace/card-heading";
import { ConfirmDetailsDialog } from "@/components/workspace/confirm-details-dialog";
import { type SlotConfig } from "@/components/workspace/slots";
import { reportHasErrors, ValidationReport } from "@/components/workspace/validation-report";
import type { CsvValidationReport } from "@/services/workspace";

interface ValidationCardProps {
  slot: SlotConfig;
  uploaded: boolean;
  busy: boolean;
  report: CsvValidationReport | null;
  validating: boolean;
  confirmed: boolean;
  confirming: boolean;
  onReplace: (file: File) => void;
  onValidate: () => void;
  onConfirm: () => Promise<boolean>;
}

export function ValidationCard({
  slot,
  uploaded,
  busy,
  report,
  validating,
  confirmed,
  confirming,
  onReplace,
  onValidate,
  onConfirm,
}: ValidationCardProps) {
  const replaceRef = useRef<HTMLInputElement>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [hiddenReport, setHiddenReport] = useState<CsvValidationReport | null>(null);
  const open = !report || hiddenReport !== report;
  const hasErrors = report ? reportHasErrors(report) : false;
  const canConfirm = Boolean(
    report &&
      !report.missing_columns?.length &&
      !report.duplicate_columns?.length &&
      report.valid_rows > 0,
  );
  const actionsDisabled = validating || confirming || busy;
  const blockReason = !report
    ? null
    : report.missing_columns?.length
      ? `Confirm is disabled: add the missing ${report.missing_columns.length === 1 ? "column" : "columns"} (${report.missing_columns.join(", ")}) and replace the file.`
      : report.duplicate_columns?.length
        ? `Confirm is disabled: remove the duplicate ${report.duplicate_columns.length === 1 ? "column" : "columns"} (${report.duplicate_columns.join(", ")}) and replace the file.`
        : report.valid_rows === 0
          ? "Confirm is disabled: no row is valid. Every row has an empty cell or a repeated AppNo + RollNo."
          : null;

  async function handleConfirm() {
    setDialogOpen(false);
    await onConfirm();
  }

  function pickReplacement(next: File | undefined) {
    if (!next) return;
    const ext = next.name.slice(next.name.lastIndexOf(".")).toLowerCase();
    if (!slot.extensions.includes(ext)) {
      toast.error(`Please choose a ${slot.extensions.join(" or ")} file.`);
      return;
    }
    onReplace(next);
  }

  const badge = confirmed
    ? { text: "Confirmed", variant: "default" as const }
    : report
      ? hasErrors
        ? { text: "Needs fixes", variant: "destructive" as const }
        : { text: "Valid", variant: "default" as const }
      : { text: uploaded ? "Not validated" : "Waiting for file", variant: "secondary" as const };

  return (
    <Card className="gap-0 rounded-2xl py-0 ring-0 border border-neutral-300 shadow-sm dark:border-neutral-700">
      <Collapsible open={open} onOpenChange={(next) => setHiddenReport(next ? null : report)}>
        <CardHeading
          icon={FileSpreadsheet}
          title="Student data check"
          badge={<Badge variant={badge.variant}>{badge.text}</Badge>}
          description={
              report && !open ? (
                <>
                  <span className="font-medium text-foreground tabular-nums">
                    {report.valid_rows.toLocaleString()}
                  </span>{" "}
                  valid of{" "}
                  <span className="tabular-nums">{report.total_rows.toLocaleString()}</span> rows
                  {report.invalid_rows > 0 && (
                    <>
                      {" · "}
                      <span className="text-amber-600 tabular-nums dark:text-amber-400">
                        {report.invalid_rows.toLocaleString()} invalid
                      </span>
                    </>
                  )}
                </>
              ) : (
                "Validate the uploaded file, then confirm it to unlock the photos."
              )
          }
          action={
            report && (
              <CollapsibleTrigger render={<Button type="button" variant="outline" size="sm" />}>
                <ChevronDown className={cn("transition-transform duration-200", open && "rotate-180")} />
                {open ? "Hide details" : "Show details"}
              </CollapsibleTrigger>
            )
          }
        />

        <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0 motion-reduce:transition-none">
          <div className="border-t border-border px-6 py-6">
            {report ? (
              <ValidationReport report={report} />
            ) : (
              <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border p-6 text-center">
                <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <FileSearch className="size-5" />
                </span>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {uploaded
                    ? "File uploaded. Validate it to check the columns and find rows with empty cells."
                    : "Upload the student data file first. Its row counts, missing columns and empty cells show here."}
                </p>
              </div>
            )}
          </div>
        </CollapsibleContent>
      </Collapsible>

      {uploaded && (
        <div className="border-t border-border px-6 py-4">
          {confirmed ? (
            <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
              <Lock className="size-4 text-primary" />
              Student data is confirmed and locked. Upload the photos and QR codes next.
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              {report && (
                <Button
                  type="button"
                  size="lg"
                  className="h-10 px-5"
                  disabled={actionsDisabled || !canConfirm}
                  onClick={() => setDialogOpen(true)}
                >
                  <Lock />
                  Confirm &amp; lock
                </Button>
              )}
              <Button
                type="button"
                size="lg"
                className="h-10 px-5"
                variant={report ? "outline" : "default"}
                disabled={actionsDisabled}
                onClick={onValidate}
              >
                {validating ? <Loader className="animate-spin" /> : <ShieldCheck />}
                {validating ? "Validating…" : report ? "Validate again" : "Validate"}
              </Button>
              <Button
                type="button"
                size="lg"
                className="h-10 px-5"
                variant={report && !canConfirm ? "default" : "outline"}
                disabled={actionsDisabled}
                onClick={() => replaceRef.current?.click()}
              >
                <RefreshCw />
                Replace file
              </Button>
              <input
                ref={replaceRef}
                type="file"
                accept={slot.extensions.join(",")}
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  pickReplacement(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {blockReason ? (
                <p className="w-full text-sm text-destructive">{blockReason}</p>
              ) : (
                report &&
                hasErrors && (
                  <p className="text-sm text-muted-foreground">
                    Invalid rows are skipped when you confirm.
                  </p>
                )
              )}
            </div>
          )}
        </div>
      )}

      <LoadingOverlay
        open={validating}
        icon={FileSearch}
        title="Checking your file"
        description="Reading every row to find missing columns, empty cells and duplicate students."
      />
      <LoadingOverlay
        open={confirming}
        icon={Lock}
        title="Saving student data"
        description="Storing the valid rows in this workspace. Keep this page open."
      />

      {report && (
        <ConfirmDetailsDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          report={report}
          confirming={confirming}
          onConfirm={handleConfirm}
        />
      )}
    </Card>
  );
}
