"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CreateWorkspaceForm } from "@/components/workspace/create-workspace-form";
import { FileCircle, type SlotStatus } from "@/components/workspace/file-circle";
import {
  renameForUpload,
  SLOTS,
  type SlotKey,
} from "@/components/workspace/slots";
import { UploadActions } from "@/components/workspace/upload-actions";
import { WorkspaceDetails } from "@/components/workspace/workspace-details";
import {
  getUploadErrorMessage,
  isUploadCancelled,
  uploadFileInChunks,
} from "@/services/chunk-upload";
import type { Workspace } from "@/services/workspace";

interface SlotState {
  file: File | null;
  status: SlotStatus;
  loadedBytes: number;
  error: string | null;
}

type SlotMap = Record<SlotKey, SlotState>;

const emptySlot = (): SlotState => ({
  file: null,
  status: "idle",
  loadedBytes: 0,
  error: null,
});

const initialSlots = (): SlotMap => ({
  data: emptySlot(),
  images: emptySlot(),
  qr: emptySlot(),
});

export function WorkspaceFlow() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [slots, setSlots] = useState<SlotMap>(initialSlots);
  const [running, setRunning] = useState(false);

  const slotsRef = useRef<SlotMap>(slots);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  function patchSlot(key: SlotKey, patch: Partial<SlotState>) {
    slotsRef.current = {
      ...slotsRef.current,
      [key]: { ...slotsRef.current[key], ...patch },
    };
    setSlots(slotsRef.current);
  }

  function startOver() {
    slotsRef.current = initialSlots();
    setSlots(slotsRef.current);
    setWorkspace(null);
  }

  async function uploadAll() {
    if (!workspace || running) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);

    try {
      for (const slot of SLOTS) {
        const { file, status } = slotsRef.current[slot.key];
        if (!file || status === "done") continue;

        patchSlot(slot.key, { status: "uploading", loadedBytes: 0, error: null });
        try {
          await uploadFileInChunks(renameForUpload(file, slot), {
            workspaceId: workspace.id,
            signal: controller.signal,
            onProgress: (p) =>
              patchSlot(slot.key, {
                status: p.phase === "merging" ? "merging" : "uploading",
                loadedBytes: p.loadedBytes,
              }),
          });
          patchSlot(slot.key, { status: "done", loadedBytes: file.size });
        } catch (err) {
          if (controller.signal.aborted || isUploadCancelled(err)) {
            patchSlot(slot.key, { status: "idle", loadedBytes: 0 });
            toast.info("Upload cancelled");
          } else {
            const message = getUploadErrorMessage(err);
            patchSlot(slot.key, { status: "error", loadedBytes: 0, error: message });
            toast.error(`${slot.uploadName(file)}: ${message}`);
          }
          return;
        }
      }
      toast.success("All files uploaded");
    } finally {
      abortRef.current = null;
      setRunning(false);
    }
  }

  const states = SLOTS.map((slot) => slots[slot.key]);
  const allSelected = states.every((s) => s.file);
  const allDone = allSelected && states.every((s) => s.status === "done");
  const hasError = states.some((s) => s.status === "error");
  const doneCount = states.filter((s) => s.status === "done").length;

  const totalBytes = states.reduce((sum, s) => sum + (s.file?.size ?? 0), 0);
  const loadedBytes = states.reduce(
    (sum, s) => sum + (s.status === "done" ? (s.file?.size ?? 0) : s.loadedBytes),
    0,
  );
  const overallPercent = totalBytes ? Math.round((loadedBytes / totalBytes) * 100) : 0;
  const activeSlot = SLOTS.find((slot) =>
    ["uploading", "merging"].includes(slots[slot.key].status),
  );
  const activeFile = activeSlot ? slots[activeSlot.key].file : null;

  return (
    <div className="flex flex-1 flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      {workspace ? (
        <WorkspaceDetails
          workspace={workspace}
          phase={allDone ? "done" : running ? "uploading" : hasError ? "error" : "waiting"}
          uploadedCount={doneCount}
          totalFiles={SLOTS.length}
          canReset={!running}
          onReset={startOver}
        />
      ) : (
        <CreateWorkspaceForm onCreated={setWorkspace} />
      )}

      <Card className="flex-1 gap-0 py-0">
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            <h2 className="font-semibold">Files</h2>
            <p className="text-sm text-muted-foreground">
              Select all three files, then upload them together.
            </p>
          </div>
          <Badge variant="secondary">
            {states.filter((state) => state.file).length} of {SLOTS.length} selected
          </Badge>
        </div>

        <div className="grid flex-1 content-center gap-10 px-5 py-10 sm:grid-cols-3 sm:gap-6 lg:py-14">
          {SLOTS.map((slot) => {
            const state = slots[slot.key];
            return (
              <FileCircle
                key={slot.key}
                title={slot.title}
                description={slot.description}
                icon={slot.icon}
                tint={slot.tint}
                extensions={slot.extensions}
                uploadName={state.file ? slot.uploadName(state.file) : null}
                file={state.file}
                onFileChange={(file) =>
                  patchSlot(slot.key, {
                    file,
                    status: "idle",
                    loadedBytes: 0,
                    error: null,
                  })
                }
                locked={!workspace}
                status={state.status}
                percent={
                  state.file ? Math.round((state.loadedBytes / state.file.size) * 100) : 0
                }
                error={state.error}
              />
            );
          })}
        </div>

        <div className="border-t border-border px-5 py-4">
          <UploadActions
            workspaceName={workspace?.name ?? null}
            workspaceReady={workspace !== null}
            running={running}
            allSelected={allSelected}
            allDone={allDone}
            hasError={hasError}
            overallPercent={overallPercent}
            progressLabel={
              activeSlot && activeFile
                ? `Uploading file ${doneCount + 1} of ${SLOTS.length} · ${activeSlot.uploadName(activeFile)}`
                : null
            }
            cancelDisabled={activeSlot ? slots[activeSlot.key].status === "merging" : false}
            onUpload={uploadAll}
            onCancel={() => abortRef.current?.abort()}
          />
        </div>
      </Card>
    </div>
  );
}
