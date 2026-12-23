import { PartyPopper } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@/components/ui/progress";

interface UploadActionsProps {
  workspaceName: string | null;
  workspaceReady: boolean;
  running: boolean;
  allSelected: boolean;
  allDone: boolean;
  hasError: boolean;
  overallPercent: number;
  progressLabel: string | null;
  cancelDisabled: boolean;
  onUpload: () => void;
  onCancel: () => void;
}

export function UploadActions({
  workspaceName,
  workspaceReady,
  running,
  allSelected,
  allDone,
  hasError,
  overallPercent,
  progressLabel,
  cancelDisabled,
  onUpload,
  onCancel,
}: UploadActionsProps) {
  if (running && progressLabel) {
    return (
      <div className="flex flex-wrap items-end gap-4">
        <Progress
          value={overallPercent}
          className="min-w-64 flex-1 gap-2 [&_[data-slot=progress-track]]:h-2"
        >
          <ProgressLabel className="text-xs">{progressLabel}</ProgressLabel>
          <ProgressValue className="text-base font-semibold text-foreground">
            {() => `${overallPercent}%`}
          </ProgressValue>
        </Progress>
        <Button type="button" variant="outline" disabled={cancelDisabled} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    );
  }

  if (allDone) {
    return (
      <div role="status" className="flex items-start gap-3 rounded-lg bg-primary/10 p-3 text-sm">
        <PartyPopper className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          All three files are uploaded to <strong>{workspaceName}</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="button"
        size="lg"
        className="h-10 px-5"
        disabled={!workspaceReady || !allSelected || running}
        onClick={onUpload}
      >
        {hasError ? "Retry upload" : "Upload all files"}
      </Button>
      {!workspaceReady ? (
        <p className="text-sm text-muted-foreground">Create a workspace to enable uploads.</p>
      ) : !allSelected ? (
        <p className="text-sm text-muted-foreground">Select all three files to continue.</p>
      ) : (
        <p className="text-sm text-muted-foreground">Files are renamed automatically before they are sent.</p>
      )}
    </div>
  );
}
