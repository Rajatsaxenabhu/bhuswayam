import { api } from "@/services/api";

export const NEW_WORKSPACE_ENDPOINT = "/api/bhu_swayam/new_workspace";

export interface Workspace {
  id: number;
  name: string;
  description: string | null;
  createdAt: Date;
}

function extractWorkspaceId(data: unknown): number | null {
  if (typeof data !== "object" || data === null) return null;
  const record = data as Record<string, unknown>;
  const raw = record.id ?? record.workspace_id;
  const id = typeof raw === "string" ? Number(raw) : raw;
  return typeof id === "number" && Number.isInteger(id) ? id : null;
}

export async function createWorkspace(input: {
  name: string;
  description: string;
}): Promise<Workspace> {
  const name = input.name.trim();
  const description = input.description.trim() || null;

  const { message } = await api.post<unknown>(NEW_WORKSPACE_ENDPOINT, {
    body: { name, description },
  });

  const id = extractWorkspaceId(message);
  if (id === null) {
    throw new Error("The workspace was created, but the server did not return its id.");
  }
  return { id, name, description, createdAt: new Date() };
}
