"use client";

import { FileBadge } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { LoadingOverlay } from "@/components/loading-overlay";
import { Button } from "@/components/ui/button";
import { useSSE } from "@/services/sse";
import { clearTaskId, TASK_STATUS_ENDPOINT, useActiveTask } from "@/services/tasks";

const RETRY_DELAY = 5000;
const RETRIES_BEFORE_CLOSE = 3;

interface TaskUpdate {
  status: string;
  progress?: number;
  message?: string;
}

function parseUpdate(data: string | null): TaskUpdate | null {
  if (!data) return null;
  try {
    return JSON.parse(data) as TaskUpdate;
  } catch {
    return null;
  }
}

interface TaskStreamProps {
  workspaceId: number;
  taskId: string;
  attempt: number;
  onRetry: () => void;
  onFinished?: () => void;
}

function TaskStream({ workspaceId, taskId, attempt, onRetry, onFinished }: TaskStreamProps) {
  const { lastMessage, isConnected } = useSSE(`${TASK_STATUS_ENDPOINT}/${taskId}`, { reconnect: true });
  const update = parseUpdate(lastMessage);
  const status = update?.status;
  const message = update?.message;
  const percent = update?.progress ?? 0;

  useEffect(() => {
    if (message === "task not found") {
      clearTaskId(workspaceId);
      return;
    }
    if (status === "success" || status === "completed") {
      if (message) toast.warning(message);
      else toast.success("Certificates generated");
    } else if (status === "failed" || status === "cancelled") {
      toast.error(message ?? "Certificate generation failed");
    } else {
      return;
    }
    clearTaskId(workspaceId);
    onFinished?.();
  }, [status, message, workspaceId, onFinished]);

  useEffect(() => {
    if (isConnected) return;
    const timer = setTimeout(onRetry, RETRY_DELAY);
    return () => clearTimeout(timer);
  }, [isConnected, onRetry]);

  const lost = !isConnected && attempt >= RETRIES_BEFORE_CLOSE;

  return (
    <LoadingOverlay
      open
      icon={FileBadge}
      title={lost ? "Connection lost" : `Generating certificates… ${percent}%`}
      description={
        lost
          ? "The task status is unavailable. Trying to reconnect."
          : "This page is locked until the task finishes."
      }
      progress={percent}
    >
      {lost && (
        <Button type="button" variant="outline" onClick={() => clearTaskId(workspaceId)}>
          Unlock page
        </Button>
      )}
    </LoadingOverlay>
  );
}

interface TaskLockOverlayProps {
  workspaceIds: number[];
  onFinished?: () => void;
}

export function TaskLockOverlay({ workspaceIds, onFinished }: TaskLockOverlayProps) {
  const task = useActiveTask(workspaceIds);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  if (!task) return null;

  return (
    <TaskStream
      key={`${task.taskId}-${attempt}`}
      {...task}
      attempt={attempt}
      onRetry={retry}
      onFinished={onFinished}
    />
  );
}
