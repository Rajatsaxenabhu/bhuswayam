"use client";

import { CircleAlert } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { TaskLockOverlay } from "@/components/task-lock-overlay";
import { Spinner } from "@/components/ui/spinner";
import { StudentTable } from "@/components/workspacedetails/student-table";
import { WorkspaceHeader } from "@/components/workspacedetails/workspace-header";
import { WorkspaceStats } from "@/components/workspacedetails/workspace-stats";
import { getUploadErrorMessage } from "@/services/chunk-upload";
import { getDashboard, getWorkspaceFilters, type Workspace, type WorkspaceFilterOptions } from "@/services/workspace";

export function WorkspaceDetailsView({ workspaceId }: { workspaceId: number }) {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [options, setOptions] = useState<WorkspaceFilterOptions | null>(null);
  const reload = useCallback(() => setVersion((value) => value + 1), []);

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

  useEffect(() => {
    const controller = new AbortController();
    getWorkspaceFilters(workspaceId, controller.signal)
      .then(setOptions)
      .catch((err) => {
        if (!controller.signal.aborted) toast.error(getUploadErrorMessage(err));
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
      <WorkspaceHeader workspace={workspace} />
      <TaskLockOverlay workspaceIds={[workspace.id]} onFinished={reload} />
      {options && <WorkspaceStats options={options} />}
      <StudentTable key={version} workspaceId={workspace.id} options={options} />
    </>
  );
}
