import axios from "axios";

import { api, ApiError } from "@/services/api";

export const UPLOAD_CHUNK_ENDPOINT = "/api/bhu_swayam/upload_data_chunk";

export const UPLOAD_COMPLETE_ENDPOINT = "/api/bhu_swayam/upload/complete";

export const CHUNK_SIZE = 5 * 1024 * 1024;

const MAX_ATTEMPTS = 3;

export interface ChunkProgress {
  percent: number;
  chunk: number;
  totalChunks: number;
  loadedBytes: number;
  totalBytes: number;
  phase: "uploading" | "merging";
}

export interface ChunkUploadResult {
  uploadId: string;
  totalChunks: number;
  filename: string;
}

interface UploadOptions {
  workspaceId: number;
  chunkSize?: number;
  signal?: AbortSignal;
  onProgress?: (progress: ChunkProgress) => void;
}

function createUploadId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Upload cancelled", "AbortError"));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Upload cancelled", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function isUploadCancelled(error: unknown): boolean {
  return (
    axios.isCancel(error) ||
    (error instanceof DOMException && error.name === "AbortError")
  );
}

export function getUploadErrorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (axios.isAxiosError(error) && !error.response) {
    return "Cannot reach the server. Check your connection and try again.";
  }
  if (error instanceof Error) return error.message;
  return "Upload failed";
}

function isRetryable(error: unknown): boolean {
  if (isUploadCancelled(error)) return false;
  if (error instanceof ApiError) return error.status >= 500;
  return true;
}

export async function uploadFileInChunks(
  file: File,
  { workspaceId, chunkSize = CHUNK_SIZE, signal, onProgress }: UploadOptions,
): Promise<ChunkUploadResult> {
  const uploadId = createUploadId();
  const totalChunks = Math.max(1, Math.ceil(file.size / chunkSize));
  let uploadedBytes = 0;

  const report = (chunk: number, inFlightBytes: number) => {
    const loadedBytes = Math.min(file.size, uploadedBytes + inFlightBytes);
    const percent = file.size ? Math.round((loadedBytes / file.size) * 100) : 100;
    onProgress?.({
      percent,
      chunk,
      totalChunks,
      loadedBytes,
      totalBytes: file.size,
      phase: "uploading",
    });
  };

  for (let index = 0; index < totalChunks; index++) {
    const blob = file.slice(index * chunkSize, Math.min(file.size, (index + 1) * chunkSize));

    for (let attempt = 1; ; attempt++) {
      try {
        report(index + 1, 0);

        const body = new FormData();
        body.append("file", blob, `${file.name}.part${index}`);

        await api.post(UPLOAD_CHUNK_ENDPOINT, {
          body,
          headers: { "upload-id": uploadId, "chunk-index": String(index) },
          signal,
          onUploadProgress: (event) => report(index + 1, Math.min(event.loaded, blob.size)),
        });
        break;
      } catch (error) {
        if (attempt >= MAX_ATTEMPTS || !isRetryable(error)) throw error;
        await sleep(attempt * 1000, signal);
      }
    }

    uploadedBytes += blob.size;
    report(index + 1, 0);
  }

  onProgress?.({
    percent: 100,
    chunk: totalChunks,
    totalChunks,
    loadedBytes: file.size,
    totalBytes: file.size,
    phase: "merging",
  });
  await api.post(UPLOAD_COMPLETE_ENDPOINT, {
    body: {
      upload_id: uploadId,
      total_chunks: totalChunks,
      filename: file.name,
      workspace_id: workspaceId,
    },
    signal,
  });

  return { uploadId, totalChunks, filename: file.name };
}
