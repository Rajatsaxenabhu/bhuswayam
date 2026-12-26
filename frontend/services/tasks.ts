import { useSyncExternalStore } from "react";

export const TASK_STATUS_ENDPOINT = "/api/tasks/task_status";

const storageKey = (workspaceId: number) => `certificate-task:${workspaceId}`;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function saveTaskId(workspaceId: number, taskId: string) {
  localStorage.setItem(storageKey(workspaceId), taskId);
  notify();
}

export function clearTaskId(workspaceId: number) {
  localStorage.removeItem(storageKey(workspaceId));
  notify();
}

export function useActiveTask(workspaceIds: number[]) {
  const active = useSyncExternalStore(
    subscribe,
    () => {
      const id = workspaceIds.find((item) => localStorage.getItem(storageKey(item)));
      return id === undefined ? null : `${id}|${localStorage.getItem(storageKey(id))}`;
    },
    () => null,
  );
  if (!active) return null;

  const [workspaceId, taskId] = active.split("|");
  return { workspaceId: Number(workspaceId), taskId };
}
