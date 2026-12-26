"use client";

import { CircleAlert, CircleCheck, Loader, RefreshCw } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useSSE } from "@/services/sse";
import { TASK_STATUS_ENDPOINT } from "@/services/tasks";

interface TaskUpdate {
  status: string;
  progress?: number;
  message?: string;
}

const LABELS: Record<string, string> = {
  connecting: "Connecting to the task",
  pending: "Waiting to start",
  started: "Generating certificates",
  success: "Certificates generated",
  completed: "Certificates generated",
  failed: "Certificate generation failed",
  cancelled: "Certificate generation cancelled",
  error: "Status unavailable",
};

const FINISHED = ["success", "completed"];
const STOPPED = ["failed", "cancelled", "error"];

function parseUpdate(data: string | null): TaskUpdate | null {
  if (!data) return null;
  try {
    return JSON.parse(data) as TaskUpdate;
  } catch {
    return null;
  }
}

interface TaskStatusProps {
  taskId: string;
  hideWhenMissing?: boolean;
}

function TaskStream({ taskId, hideWhenMissing, onReconnect }: TaskStatusProps & { onReconnect: () => void }) {
  const { lastMessage, isConnected } = useSSE(`${TASK_STATUS_ENDPOINT}/${taskId}`);
  const update = parseUpdate(lastMessage);

  if (hideWhenMissing && update?.message === "task not found") return null;

  const status = update?.status ?? "connecting";
  const done = FINISHED.includes(status);
  const stopped = STOPPED.includes(status);
  const percent = done ? 100 : (update?.progress ?? 0);
  const Icon = done ? CircleCheck : stopped ? CircleAlert : Loader;

  return (
    <Card className="gap-4 rounded-2xl px-6 py-5 ring-0 border border-neutral-300 shadow-sm dark:border-neutral-700">
      <div role="status" className="flex items-center gap-3">
        <Icon
          className={cn(
            "size-5 shrink-0",
            done && "text-emerald-600 dark:text-emerald-400",
            stopped && "text-destructive",
            !done && !stopped && "animate-spin motion-reduce:animate-none",
          )}
        />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{LABELS[status] ?? status}</p>
          {update?.message && <p className="text-muted-foreground">{update.message}</p>}
        </div>
        {!stopped && <span className="text-muted-foreground tabular-nums">{percent}%</span>}
      </div>

      {!stopped && <Progress value={percent} aria-label="Certificate generation progress" />}

      {!isConnected && !done && status !== "failed" && status !== "cancelled" && (
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={onReconnect}>
          <RefreshCw />
          Reconnect
        </Button>
      )}
    </Card>
  );
}

export function TaskStatusCard(props: TaskStatusProps) {
  const [attempt, setAttempt] = useState(0);

  return <TaskStream key={`${props.taskId}-${attempt}`} {...props} onReconnect={() => setAttempt((value) => value + 1)} />;
}
