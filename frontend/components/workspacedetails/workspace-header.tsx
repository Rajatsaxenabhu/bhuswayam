import { ArrowLeft, CalendarClock, CircleCheck, Clock, Upload } from "lucide-react";
import Link from "next/link";

import { DownloadWorkspaceButton } from "@/components/download-workspace-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Workspace } from "@/services/workspace";

export function WorkspaceHeader({ workspace }: { workspace: Workspace }) {
  const StatusIcon = workspace.built ? CircleCheck : Clock;

  return (
    <header className="flex flex-col gap-3">
      <Link
        href="/dashboard"
        className="flex w-fit items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Dashboard
      </Link>

      <Card className="flex-row flex-wrap items-center justify-between gap-5 rounded-2xl border border-border bg-card px-5 py-5 shadow-sm ring-0 sm:px-6">
        <div className="flex min-w-0 flex-1 basis-72 items-center gap-4">
          <span
            aria-hidden
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-xl font-semibold text-primary uppercase"
          >
            {Array.from(workspace.name)[0]}
          </span>
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-semibold tracking-tight break-words sm:text-3xl">{workspace.name}</h1>
              <Badge
                variant="outline"
                className={cn(
                  "gap-1",
                  workspace.built && "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                )}
              >
                <StatusIcon />
                {workspace.built ? "Built" : "Not built"}
              </Badge>
            </div>
            {workspace.description && <p className="text-muted-foreground break-words">{workspace.description}</p>}
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarClock className="size-3.5" />
              Created {formatDateTime(workspace.createdAt)}
            </p>
          </div>
        </div>

        {workspace.built ? (
          <DownloadWorkspaceButton workspaceId={workspace.id} variant="default" className="h-10 w-full gap-2 rounded-full px-5 sm:w-auto" />
        ) : (
          <Link href={`/workspace?id=${workspace.id}`} className={cn(buttonVariants(), "h-10 w-full gap-2 rounded-full px-5 sm:w-auto")}>
            <Upload />
            Continue upload
          </Link>
        )}
      </Card>
    </header>
  );
}
