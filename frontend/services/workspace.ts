import { api, ApiError, authFetch } from "@/services/api";

export const NEW_WORKSPACE_ENDPOINT = "/api/bhu_swayam/new_workspace";
export const VALIDATE_WORKSPACE_ENDPOINT = "/api/bhu_swayam/workspace_valid";
export const DUMMY_CSV_ENDPOINT = "/api/bhu_swayam/get_dummy_csv";
export const VALIDATE_USER_DETAILS_ENDPOINT = "/api/bhu_swayam/users_detail_valid";
export const CONFIRM_USER_DETAILS_ENDPOINT = "/api/bhu_swayam/confirm_detail_valid";

export interface Workspace {
  id: number;
  name: string;
  description: string | null;
  createdAt: Date;
  built?: boolean;
}

export const DASHBOARD_ENDPOINT = "/api/bhu_swayam/dashboard";

export interface Dashboard {
  workspaces: Workspace[];
  students: number;
  passed: number;
  failed: number;
  gold: number;
  silver: number;
  bronze: number;
}

interface DashboardResponse {
  workspace: {
    id: number;
    name: string;
    description: string | null;
    is_valid: boolean;
    created_at: string;
  }[];
  user: number;
  passed_user: number;
  failed_user: number;
  gold_user: number;
  silver_user: number;
  bronze_user: number;
}

export async function getDashboard(signal?: AbortSignal): Promise<Dashboard> {
  const { message } = await api.get<DashboardResponse>(DASHBOARD_ENDPOINT, { signal });
  if (!message || !Array.isArray(message.workspace)) {
    throw new Error("The server did not return dashboard data.");
  }
  return {
    students: message.user,
    passed: message.passed_user,
    failed: message.failed_user,
    gold: message.gold_user,
    silver: message.silver_user,
    bronze: message.bronze_user,
    workspaces: message.workspace.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      createdAt: new Date(item.created_at),
      built: item.is_valid,
    })),
  };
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

export async function validateWorkspace(workspaceId: number): Promise<unknown> {
  const { message } = await api.post<unknown>(VALIDATE_WORKSPACE_ENDPOINT, {
    body: { work_id: workspaceId },
  });
  return message;
}

export async function downloadDummyCsv(): Promise<void> {
  const { message } = await api.get<Blob>(DUMMY_CSV_ENDPOINT, { responseType: "blob" });
  if (!message) throw new Error("The server returned an empty sample file.");

  const url = URL.createObjectURL(message);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sample_user_detail.xlsx";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export interface CsvValidationReport {
  missing_columns: string[] | null;
  extra_columns: string[] | null;
  duplicate_columns: string[] | null;
  empty_counts: Record<string, number> | null;
  duplicate_rows?: number;
  total_rows: number;
  invalid_rows: number;
  valid_rows: number;
}

export async function validateUserDetails(workspaceId: number): Promise<CsvValidationReport> {
  const { message } = await api.post<CsvValidationReport>(VALIDATE_USER_DETAILS_ENDPOINT, {
    body: { work_id: workspaceId },
  });
  if (!message || typeof message.total_rows !== "number") {
    throw new Error("The server did not return validation results.");
  }
  return message;
}

export const VALIDATE_STUDENT_PICS_ENDPOINT = "/api/bhu_swayam/student_pic_valid";
export const VALIDATE_STUDENT_QR_ENDPOINT = "/api/bhu_swayam/qr_valid";

export interface ZipValidationReport {
  total: number;
  invalid: number;
  expected: number;
  matched: number;
  missing: string[];
  extra: string[];
}

async function validateZip(
  endpoint: string,
  workspaceId: number,
  keys: { total: string; invalid: string; expected: string; matched: string; missing: string; extra: string },
): Promise<ZipValidationReport> {
  const { message } = await api.post<Record<string, unknown>>(endpoint, {
    body: { work_id: workspaceId },
  });
  if (!message || typeof message[keys.expected] !== "number") {
    throw new Error("The server did not return validation results.");
  }
  const count = (key: string) => Number(message[key] ?? 0);
  const list = (key: string) => (Array.isArray(message[key]) ? (message[key] as unknown[]).map(String) : []);
  return {
    total: count(keys.total),
    invalid: count(keys.invalid),
    expected: count(keys.expected),
    matched: count(keys.matched),
    missing: list(keys.missing),
    extra: list(keys.extra),
  };
}

export function validateStudentPics(workspaceId: number) {
  return validateZip(VALIDATE_STUDENT_PICS_ENDPOINT, workspaceId, {
    total: "total_images",
    invalid: "invalid_images",
    expected: "expected_photos",
    matched: "matched_photos",
    missing: "missing_photos",
    extra: "extra_photos",
  });
}

export function validateStudentQr(workspaceId: number) {
  return validateZip(VALIDATE_STUDENT_QR_ENDPOINT, workspaceId, {
    total: "total_qr",
    invalid: "invalid_qr",
    expected: "expected_qr",
    matched: "matched_qr",
    missing: "missing_qr",
    extra: "extra_qr",
  });
}

export const COMPLETE_WORKSPACE_ENDPOINT = "/api/bhu_swayam/complete_workspace";

export async function completeWorkspace(workspaceId: number): Promise<string> {
  const { message } = await api.post<string>(COMPLETE_WORKSPACE_ENDPOINT, {
    body: { work_id: workspaceId },
  });
  if (typeof message !== "string" || !message) {
    throw new Error("The server did not return a task id.");
  }
  return message;
}

export async function confirmUserDetails(workspaceId: number): Promise<unknown> {
  const { message } = await api.post<unknown>(CONFIRM_USER_DETAILS_ENDPOINT, {
    body: { work_id: workspaceId },
  });
  return message;
}

export const LOAD_WORKSPACE_ENDPOINT = "/api/bhu_swayam/load_workspace";

export interface Student {
  id: number; // database id, for follow-up queries
  workspace_id: number;
  Name: string;
  AppNo: string;
  RollNo: string;
  Course_Code: string;
  Course_Name: string;
  Internal_Marks: string;
  External_Marks: string;
  Total_Percentage: string;
  Medal: string;
  Institue_Name: string;
  Institue_Code: string;
  Credits: string;
  Semester: string;
  Course_Coordinator_Name: string;
  Week: string;
  Photo_Name: string;
  QR_Name: string | null;
  Certificate: boolean;
}

export const WORKSPACE_FILTER_ENDPOINT = "/api/bhu_swayam/workspace_filter";

export type StudentFilterKey = "Course_Name" | "Medal" | "Institue_Name" | "Week";

export type StudentFilters = Record<StudentFilterKey, string[]>;

export interface FilterOption {
  value: string;
  count: number;
}

export type WorkspaceFilterOptions = Record<StudentFilterKey, FilterOption[]>;

export const NO_FILTERS: StudentFilters = { Course_Name: [], Medal: [], Institue_Name: [], Week: [] };

export async function getWorkspaceFilters(workspaceId: number, signal?: AbortSignal): Promise<WorkspaceFilterOptions> {
  const { message } = await api.get<WorkspaceFilterOptions>(`${WORKSPACE_FILTER_ENDPOINT}/${workspaceId}`, { signal });
  if (!message) throw new Error("The server did not return filter options.");
  return { ...message, Week: [...message.Week].sort((a, b) => Number(a.value) - Number(b.value)) };
}

export async function loadWorkspaceStudents(
  workspaceId: number,
  page: number,
  pageSize: number,
  filters: StudentFilters,
  signal?: AbortSignal,
): Promise<Student[]> {
  const filtered = Object.values(filters).some((values) => values.length > 0);
  const { message } = await api.post<Student[]>(LOAD_WORKSPACE_ENDPOINT, {
    body: { work_id: workspaceId, all_data: false, page, page_size: pageSize, filter: filtered ? filters : null },
    signal,
  });
  if (!Array.isArray(message)) throw new Error("The server did not return student data.");
  return message;
}

export const DOWNLOAD_CERTIFICATE_ENDPOINT = "/api/bhu_swayam/download_certificate";

export const DOWNLOAD_WORKSPACE_ENDPOINT = "/api/bhu_swayam/download_workspace";

export function workspaceDownloadUrl(workspaceId: number): string {
  return `${process.env.NEXT_PUBLIC_API_URL}${DOWNLOAD_WORKSPACE_ENDPOINT}/${workspaceId}`;
}

export async function downloadCertificate(studentId: number, fallbackName: string): Promise<void> {
  const response = await authFetch(`${DOWNLOAD_CERTIFICATE_ENDPOINT}/${studentId}`);
  if (!response.ok) throw new ApiError(response.status, await response.json().catch(() => null));

  const disposition = response.headers.get("Content-Disposition");
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = disposition?.match(/filename="?([^";]+)"?/)?.[1] ?? fallbackName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
