import { useSyncExternalStore } from "react";

export const TASK_STATUS_ENDPOINT = "/api/tasks/task_status";

const storageKey = (workspaceId: number) => `certificate-task:${workspaceId}`;
const subscribe = () => () => {};

export function saveTaskId(workspaceId: number, taskId: string) {
  localStorage.setItem(storageKey(workspaceId), taskId);
}

export function useStoredTaskId(workspaceId: number): string | null {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(storageKey(workspaceId)),
    () => null,
  );
}
