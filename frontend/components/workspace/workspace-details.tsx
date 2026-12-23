import {
  CalendarClock,
  CircleAlert,
  CircleCheck,
  Clock,
  Files,
  FolderCheck,
  Loader,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Workspace } from "@/services/workspace";

export type UploadPhase = "waiting" | "uploading" | "done" | "error";

const PHASES: Record<UploadPhase, { label: string; icon: LucideIcon; tint: string; spin?: boolean }> = {
  waiting: { label: "Waiting for files", icon: Clock, tint: "bg-muted text-muted-foreground" },
  uploading: { label: "Uploading files", icon: Loader, tint: "bg-primary/10 text-primary", spin: true },
  done: { label: "All files uploaded", icon: CircleCheck, tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  error: { label: "Upload failed", icon: CircleAlert, tint: "bg-destructive/10 text-destructive" },
};

interface StatProps {
  icon: LucideIcon;
  tint: string;
  label: string;
  value: string;
  spin?: boolean;
}

function Stat({ icon: Icon, tint, label, value, spin }: StatProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="flex items-center gap-2.5 text-sm text-muted-foreground">
        <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md", tint)}>
          <Icon className={cn("size-3.5", spin && "animate-spin")} />
        </span>
        {label}
      </dt>
      <dd className="truncate text-sm font-medium">{value}</dd>
    </div>
  );
}

interface WorkspaceDetailsProps {
  workspace: Workspace;
  phase: UploadPhase;
  uploadedCount: number;
  totalFiles: number;
  canReset: boolean;
  onReset: () => void;
}

export function WorkspaceDetails({
  workspace,
  phase,
  uploadedCount,
  totalFiles,
  canReset,
  onReset,
}: WorkspaceDetailsProps) {
  const status = PHASES[phase];

  return (
    <Card className="gap-0 rounded-2xl p-6">
      <div className="flex flex-1 flex-col gap-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-base font-semibold">Details</h2>
            <p className="text-sm text-muted-foreground">Shown on the dashboard.</p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <FolderCheck className="size-3.5" />
            Created
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="text-sm font-medium">Name</p>
          <p className="flex min-h-11 items-center rounded-[10px] border border-border bg-muted/40 px-3 py-2 text-sm font-medium break-words">
            {workspace.name}
          </p>
        </div>

        <div className="flex flex-1 flex-col gap-1.5">
          <p className="text-sm font-medium">Description</p>
          <p
            className={cn(
              "min-h-24 flex-1 rounded-[10px] border border-border bg-muted/40 px-3 py-2.5 text-sm break-words whitespace-pre-line",
              !workspace.description && "text-muted-foreground italic",
            )}
          >
            {workspace.description ?? "No description added"}
          </p>
        </div>

        <dl className="flex flex-col gap-3 rounded-[10px] border border-border p-3">
          <Stat
            icon={status.icon}
            tint={status.tint}
            label="Status"
            value={status.label}
            spin={status.spin}
          />
          <Stat
            icon={CalendarClock}
            tint="bg-primary/10 text-primary"
            label="Created"
            value={formatDateTime(workspace.createdAt)}
          />
          <Stat
            icon={Files}
            tint="bg-primary/10 text-primary"
            label="Files"
            value={`${uploadedCount} of ${totalFiles} uploaded`}
          />
        </dl>

        <Button
          type="button"
          variant="outline"
          onClick={onReset}
          disabled={!canReset}
          className="h-11 w-full rounded-[10px] font-semibold"
        >
          <RotateCcw />
          Start over
        </Button>
      </div>
    </Card>
  );
}
