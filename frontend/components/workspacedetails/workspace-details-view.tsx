"use client";

import { ArrowLeft, CalendarClock, CircleAlert, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { PageHeader } from "@/components/page-header";
import { TaskStatusCard } from "@/components/task-status-card";
import { buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { StudentTable } from "@/components/workspacedetails/student-table";
import { formatDateTime } from "@/lib/format";
import { getUploadErrorMessage } from "@/services/chunk-upload";
import { useStoredTaskId } from "@/services/tasks";
import { getDashboard, type Workspace } from "@/services/workspace";

export function WorkspaceDetailsView({ workspaceId }: { workspaceId: number }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const taskId = useStoredTaskId(workspaceId);

  useEffect(() => {
    const controller = new AbortController();
    getDashboard(controller.signal)
      .then(({ workspaces }) => {
        const found = workspaces.find((item) => item.id === workspaceId);
        if (found) setWorkspace(found);
        else setError("That workspace was not found.");
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(getUploadErrorMessage(err));
      });
    return () => controller.abort();
  }, [workspaceId]);

  if (error) {
    return (
      <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
        <CircleAlert className="size-4 shrink-0" />
        {error}
      </p>
    );
  }

  if (!workspace) {
    return (
      <div role="status" className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
        <Spinner />
        Loading workspace…
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title={workspace.name}
        description={workspace.description ?? undefined}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <CalendarClock className="size-4" />
              Created {formatDateTime(workspace.createdAt)}
            </span>
            {!workspace.built && (
              <Link href={`/workspace?id=${workspace.id}`} className={buttonVariants()}>
                <Upload />
                Continue upload
              </Link>
            )}
            <Link href="/dashboard" className={buttonVariants({ variant: "outline" })}>
              <ArrowLeft />
              Dashboard
            </Link>
          </div>
        }
      />
      {taskId && <TaskStatusCard taskId={taskId} hideWhenMissing />}
      <StudentTable workspaceId={workspace.id} />
    </>
  );
}
