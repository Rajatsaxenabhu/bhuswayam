import {
  CalendarClock,
  Check,
  CircleAlert,
  CircleCheck,
  Hammer,
  Loader,
  Lock,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";

import { LoadingOverlay } from "@/components/loading-overlay";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Workspace } from "@/services/workspace";

export type StepState = "locked" | "pending" | "uploading" | "uploaded" | "validated" | "error";

export interface StepItem {
  key: string;
  title: string;
  icon: LucideIcon;
  state: StepState;
  doneLabel?: string;
}

const STATE_TEXT: Record<StepState, string> = {
  locked: "Locked",
  pending: "Waiting for file",
  uploading: "Uploading",
  uploaded: "Needs validation",
  validated: "Validated",
  error: "Upload failed",
};

function StepRow({ step }: { step: StepItem }) {
  const done = step.state === "validated";
  const StateIcon =
    step.state === "locked"
      ? Lock
      : step.state === "uploading"
        ? Loader
        : step.state === "error"
          ? CircleAlert
          : done
            ? Check
            : step.icon;

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full border",
          done && "border-transparent bg-primary text-primary-foreground",
          step.state === "error" && "border-destructive/30 bg-destructive/10 text-destructive",
          step.state === "locked" && "border-dashed border-border text-muted-foreground/60",
          ["pending", "uploading", "uploaded"].includes(step.state) && "border-border bg-background text-foreground",
        )}
      >
        <StateIcon className={cn("size-4", step.state === "uploading" && "animate-spin")} strokeWidth={done ? 3 : 2} />
      </span>
      <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
        <p className={cn("truncate text-sm font-medium", step.state === "locked" && "text-muted-foreground")}>
          {step.title}
        </p>
        <span
          className={cn(
            "shrink-0 text-xs",
            done ? "font-medium text-primary" : "text-muted-foreground",
            step.state === "uploaded" && "font-medium text-amber-600 dark:text-amber-400",
            step.state === "error" && "font-medium text-destructive",
          )}
        >
          {done ? (step.doneLabel ?? STATE_TEXT.validated) : STATE_TEXT[step.state]}
        </span>
      </div>
    </li>
  );
}

interface WorkspaceDetailsProps {
  workspace: Workspace;
  steps: StepItem[];
  canReset: boolean;
  onReset: () => void;
  canBuild: boolean;
  building: boolean;
  built: boolean;
  buildWarning: string | null;
  onBuild: () => void;
}

export function WorkspaceDetails({
  workspace,
  steps,
  canReset,
  onReset,
  canBuild,
  building,
  built,
  buildWarning,
  onBuild,
}: WorkspaceDetailsProps) {
  const doneCount = steps.filter((step) => step.state === "validated").length;
  const percent = Math.round((doneCount / steps.length) * 100);

  return (
    <Card className="shrink-0 grow gap-0 rounded-2xl py-0 ring-0 border border-neutral-300 shadow-sm dark:border-neutral-700">
      <div className="flex flex-col gap-3 px-6 pt-6 pb-5">
        <span className="w-fit rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {built ? "Workspace built" : "Workspace created"}
        </span>
        <h2 className="text-xl font-semibold tracking-tight break-words">{workspace.name}</h2>
        <p
          className={cn(
            "text-sm break-words whitespace-pre-line text-muted-foreground",
            !workspace.description && "italic",
          )}
        >
          {workspace.description ?? "No description added"}
        </p>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarClock className="size-3.5" />
          Created {formatDateTime(workspace.createdAt)}
        </p>
      </div>

      <div className="flex flex-1 flex-col border-t border-border px-6 py-5">
        <div className="flex items-center justify-between text-sm">
          <p className="font-medium">Progress</p>
          <p className="text-muted-foreground tabular-nums">
            {doneCount} of {steps.length} done
          </p>
        </div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
        <ul className="mt-3 divide-y divide-border">
          {steps.map((step) => (
            <StepRow key={step.key} step={step} />
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2 border-t border-border px-6 py-4">
        {built ? (
          <p role="status" className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400">
            <CircleCheck className="size-4 shrink-0" />
            The workspace is built.
          </p>
        ) : (
          canBuild && (
            <>
              {buildWarning && <p className="text-xs text-amber-600 dark:text-amber-400">{buildWarning}</p>}
              <Button type="button" className="h-11 w-full rounded-[10px] font-semibold" disabled={building} onClick={onBuild}>
                {building ? <Loader className="animate-spin" /> : <Hammer />}
                {building ? "Building…" : "Build workspace"}
              </Button>
            </>
          )
        )}
        <Button
          type="button"
          variant="ghost"
          onClick={onReset}
          disabled={!canReset}
          className="w-full text-muted-foreground hover:text-foreground"
        >
          <RotateCcw />
          {built ? "New workspace" : "Start over"}
        </Button>
      </div>
      <LoadingOverlay
        open={building}
        icon={Hammer}
        title="Building workspace"
        description="Finishing your workspace. Keep this page open."
      />
    </Card>
  );
}
