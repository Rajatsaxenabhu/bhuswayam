"use client";

import { Loader, Lock, TriangleAlert } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { CsvValidationReport } from "@/services/workspace";

interface ConfirmDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: CsvValidationReport;
  confirming: boolean;
  onConfirm: () => void;
}

export function ConfirmDetailsDialog({
  open,
  onOpenChange,
  report,
  confirming,
  onConfirm,
}: ConfirmDetailsDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={(next) => !confirming && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-amber-500/10 text-amber-600 dark:text-amber-400">
            <TriangleAlert />
          </AlertDialogMedia>
          <AlertDialogTitle>Confirm and lock the student data?</AlertDialogTitle>
          <AlertDialogDescription>
            After you confirm, this file is locked. You cannot replace or validate it again in
            this workspace.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-lg border border-border p-3">
            <dt className="text-xs text-muted-foreground">Valid rows</dt>
            <dd className="text-lg font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {report.valid_rows.toLocaleString()}
            </dd>
          </div>
          <div className="rounded-lg border border-border p-3">
            <dt className="text-xs text-muted-foreground">Invalid rows</dt>
            <dd className="text-lg font-semibold tabular-nums">
              {report.invalid_rows.toLocaleString()}
            </dd>
          </div>
        </dl>

        {report.invalid_rows > 0 && (
          <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
            {report.invalid_rows.toLocaleString()} invalid{" "}
            {report.invalid_rows === 1 ? "row is" : "rows are"} skipped because of empty cells or a
            repeated AppNo + RollNo. Fix the file and replace it first if those students need
            certificates.
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={confirming}>Go back</AlertDialogCancel>
          <AlertDialogAction disabled={confirming} onClick={onConfirm}>
            {confirming ? <Loader className="animate-spin" /> : <Lock />}
            {confirming ? "Confirming…" : "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
