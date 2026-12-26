"use client";

import { CircleCheck, FileSpreadsheet, FolderUp, Images, QrCode } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { TaskStatusCard } from "@/components/task-status-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { CreateWorkspaceForm } from "@/components/workspace/create-workspace-form";
import { FileCircle, type SlotStatus } from "@/components/workspace/file-circle";
import { SampleCsvButton } from "@/components/workspace/sample-csv-button";
import {
  renameForUpload,
  SLOTS,
  type SlotKey,
} from "@/components/workspace/slots";
import { UploadActions } from "@/components/workspace/upload-actions";
import { ValidationCard } from "@/components/workspace/validation-card";
import { CardHeading } from "@/components/workspace/card-heading";
import { WorkspaceDetails, type StepItem, type StepState } from "@/components/workspace/workspace-details";
import { ZipCheckCard } from "@/components/workspace/zip-check-card";
import {
  getUploadErrorMessage,
  isUploadCancelled,
  uploadFileInChunks,
} from "@/services/chunk-upload";
import { saveTaskId } from "@/services/tasks";
import {
  completeWorkspace,
  confirmUserDetails,
  getDashboard,
  validateStudentPics,
  validateStudentQr,
  validateUserDetails,
  type CsvValidationReport,
  type ZipValidationReport,
  type Workspace,
} from "@/services/workspace";

interface SlotState {
  file: File | null;
  status: SlotStatus;
  loadedBytes: number;
  error: string | null;
}

type SlotMap = Record<SlotKey, SlotState>;
type ZipKey = "images" | "qr";
type ZipResult = { report: ZipValidationReport } | null;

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

const STEP_TEXT: Record<SlotKey, { upload: string; select: string; done: string }> = {
  data: {
    upload: "Upload student data",
    select: "Choose a .csv or .xlsx file.",
    done: "Student data uploaded. Validate and confirm it below to unlock the photos.",
  },
  images: {
    upload: "Upload photos",
    select: "Choose the photos ZIP file.",
    done: "Photos uploaded. Validate them below to unlock the QR codes.",
  },
  qr: {
    upload: "Upload QR codes",
    select: "Choose the QR codes ZIP file.",
    done: "QR codes uploaded. Validate them below.",
  },
};

export function WorkspaceFlow({ loadId }: { loadId?: number }) {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(loadId !== undefined);
  const [slots, setSlots] = useState<SlotMap>(initialSlots);
  const [running, setRunning] = useState<SlotKey | null>(null);
  const [validating, setValidating] = useState(false);
  const [report, setReport] = useState<CsvValidationReport | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [zipValidating, setZipValidating] = useState<ZipKey | null>(null);
  const [zipResults, setZipResults] = useState<Record<ZipKey, ZipResult>>({ images: null, qr: null });

  const [building, setBuilding] = useState(false);
  const [built, setBuilt] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);

  const slotsRef = useRef<SlotMap>(slots);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (loadId === undefined) return;
    const controller = new AbortController();
    getDashboard(controller.signal)
      .then(({ workspaces }) => {
        const found = workspaces.find((item) => item.id === loadId);
        if (!found) throw new Error("That workspace was not found.");
        setWorkspace(found);
        setConfirmed(Boolean(found.built));
        setBuilt(Boolean(found.built));
      })
      .catch((err) => {
        if (!controller.signal.aborted) toast.error(getUploadErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [loadId]);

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
    setReport(null);
    setConfirmed(false);
    setZipResults({ images: null, qr: null });
    setBuilt(false);
    setTaskId(null);
    setWorkspace(null);
    if (loadId !== undefined) router.replace("/workspace");
  }

  async function validate() {
    if (!workspace || validating) return;
    setValidating(true);
    try {
      const result = await validateUserDetails(workspace.id);
      setReport(result);
      toast.success("Validation finished");
    } catch (err) {
      toast.error(getUploadErrorMessage(err));
    } finally {
      setValidating(false);
    }
  }

  async function confirmDetails() {
    if (!workspace || confirming) return false;
    setConfirming(true);
    try {
      await confirmUserDetails(workspace.id);
      setConfirmed(true);
      toast.success("Student data confirmed");
      return true;
    } catch (err) {
      toast.error(getUploadErrorMessage(err));
      return false;
    } finally {
      setConfirming(false);
    }
  }

  async function buildWorkspace() {
    if (!workspace || building || built) return;
    setBuilding(true);
    try {
      const id = await completeWorkspace(workspace.id);
      saveTaskId(workspace.id, id);
      setTaskId(id);
      setBuilt(true);
      toast.success("Workspace built");
    } catch (err) {
      toast.error(getUploadErrorMessage(err));
    } finally {
      setBuilding(false);
    }
  }

  async function validateZip(key: ZipKey) {
    if (!workspace || zipValidating) return;
    setZipValidating(key);
    try {
      const result = await (key === "images" ? validateStudentPics : validateStudentQr)(workspace.id);
      setZipResults((prev) => ({ ...prev, [key]: { report: result } }));
      toast.success(key === "images" ? "Photos validated" : "QR codes validated");
    } catch (err) {
      toast.error(getUploadErrorMessage(err));
    } finally {
      setZipValidating(null);
    }
  }

  async function uploadSlot(key: SlotKey) {
    if (!workspace || running) return;
    const slot = SLOTS.find((s) => s.key === key)!;
    const { file, status } = slotsRef.current[key];
    if (!file || status === "done") return;

    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(key);
    patchSlot(key, { status: "uploading", loadedBytes: 0, error: null });

    try {
      await uploadFileInChunks(renameForUpload(file, slot), {
        workspaceId: workspace.id,
        signal: controller.signal,
        onProgress: (p) =>
          patchSlot(key, {
            status: p.phase === "merging" ? "merging" : "uploading",
            loadedBytes: p.loadedBytes,
          }),
      });
      patchSlot(key, { status: "done", loadedBytes: file.size });
      toast.success(`${slot.shortTitle} uploaded`);
    } catch (err) {
      if (controller.signal.aborted || isUploadCancelled(err)) {
        patchSlot(key, { status: "idle", loadedBytes: 0 });
        toast.info("Upload cancelled");
      } else {
        const message = getUploadErrorMessage(err);
        patchSlot(key, { status: "error", loadedBytes: 0, error: message });
        toast.error(`${slot.uploadName(file)}: ${message}`);
      }
    } finally {
      abortRef.current = null;
      setRunning(null);
    }
  }

  function selectFile(key: SlotKey, file: File | null) {
    patchSlot(key, { file, status: "idle", loadedBytes: 0, error: null });
    if (key === "data") setReport(null);
    if (key === "images") setZipResults({ images: null, qr: null });
    if (key === "qr") setZipResults((prev) => ({ ...prev, qr: null }));
  }

  const percentOf = (key: SlotKey) => {
    const state = slots[key];
    if (!state.file) return 0;
    if (state.status === "done") return 100;
    return Math.round((state.loadedBytes / state.file.size) * 100);
  };

  const states = SLOTS.map((slot) => slots[slot.key]);
  const doneCount = states.filter((s) => s.status === "done").length;
  const uploaded = (key: SlotKey) => slots[key].status === "done";
  const allChecked = confirmed && zipResults.images !== null && zipResults.qr !== null;

  const incomplete = [
    zipResults.images?.report.missing.length ? `${zipResults.images.report.missing.length.toLocaleString()} photos` : null,
    zipResults.qr?.report.missing.length ? `${zipResults.qr.report.missing.length.toLocaleString()} QR codes` : null,
  ].filter(Boolean);
  const buildWarning = incomplete.length ? `Still missing: ${incomplete.join(" and ")}.` : null;

  const activeKey: SlotKey = !confirmed ? "data" : !zipResults.images ? "images" : "qr";
  const activeSlot = SLOTS.find((slot) => slot.key === activeKey)!;
  const activeState = slots[activeKey];
  const dataSlot = SLOTS.find((slot) => slot.key === "data")!;

  const lockedFor = (key: SlotKey) =>
    !workspace || (key === "images" && !confirmed) || (key === "qr" && !zipResults.images);

  const stateOf = (key: SlotKey, validated: boolean): StepState => {
    if (built) return "validated";
    if (lockedFor(key)) return "locked";
    if (validated) return "validated";
    if (running === key || ["uploading", "merging"].includes(slots[key].status)) return "uploading";
    if (slots[key].status === "error") return "error";
    if (slots[key].status === "done") return "uploaded";
    return "pending";
  };

  const steps: StepItem[] = [
    { key: "data", title: "Student data", icon: FileSpreadsheet, state: stateOf("data", confirmed), doneLabel: "Confirmed" },
    { key: "images", title: "Photos", icon: Images, state: stateOf("images", zipResults.images !== null) },
    { key: "qr", title: "QR codes", icon: QrCode, state: stateOf("qr", zipResults.qr !== null) },
  ];

  if (loading) {
    return (
      <div role="status" className="flex flex-1 items-center justify-center gap-3 py-16 text-muted-foreground">
        <Spinner />
        Loading workspace…
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col gap-6 lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <aside className="flex min-w-0 flex-col lg:min-h-0 lg:overflow-y-auto">
        {workspace ? (
          <WorkspaceDetails
            workspace={workspace}
            steps={steps}
            canReset={!running && !validating && !confirming && !zipValidating && !building}
            canBuild={allChecked && !zipValidating}
            building={building}
            built={built}
            buildWarning={buildWarning}
            onBuild={buildWorkspace}
            onReset={startOver}
          />
        ) : (
          <CreateWorkspaceForm onCreated={setWorkspace} />
        )}
      </aside>

      <div className="relative flex min-w-0 flex-col gap-6 lg:min-h-0 lg:overflow-y-auto lg:*:shrink-0">

      {taskId && <TaskStatusCard taskId={taskId} />}

      {built && !report ? (
        <Card className="items-center justify-center gap-3 rounded-2xl px-6 py-16 text-center lg:grow ring-0 border border-neutral-300 shadow-sm dark:border-neutral-700">
          <CircleCheck className="size-10 text-emerald-600 dark:text-emerald-400" strokeWidth={1.5} />
          <h2 className="font-semibold tracking-tight">This workspace is built</h2>
          <Link href={`/workspacedetails?id=${workspace?.id}`} className={buttonVariants({ variant: "outline" })}>
            View students
          </Link>
        </Card>
      ) : (
      <Card className="min-w-0 gap-0 rounded-2xl py-0 lg:grow ring-0 border border-neutral-300 shadow-sm dark:border-neutral-700">
        <CardHeading
          className="border-b border-border"
          icon={FolderUp}
          title="Files"
          badge={
            <Badge variant="secondary">
              {doneCount} of {SLOTS.length} uploaded
            </Badge>
          }
          description="Upload and validate one file at a time: student data, then photos, then QR codes."
          action={<SampleCsvButton />}
        />

        <div className="grid flex-1 content-center gap-10 px-6 py-8 sm:grid-cols-3 sm:items-start sm:gap-4">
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
                onFileChange={(file) => selectFile(slot.key, file)}
                locked={lockedFor(slot.key)}
                status={state.status}
                percent={percentOf(slot.key)}
                error={state.error}
              />
            );
          })}
        </div>

        <div className="border-t border-border px-6 py-4">
          <UploadActions
            uploadLabel={STEP_TEXT[activeKey].upload}
            doneMessage={
              allChecked ? (
                <>
                  All files are uploaded and validated in <strong>{workspace?.name}</strong>.
                </>
              ) : (
                STEP_TEXT[activeKey].done
              )
            }
            selectHint={STEP_TEXT[activeKey].select}
            readyHint="It is renamed automatically before it is sent."
            workspaceReady={workspace !== null}
            lockedHint="Create a workspace to enable uploads."
            running={running === activeKey}
            busy={running !== null}
            allSelected={activeState.file !== null}
            allDone={uploaded(activeKey)}
            hasError={activeState.status === "error"}
            overallPercent={percentOf(activeKey)}
            progressLabel={
              activeState.file
                ? `${activeState.status === "merging" ? "Merging" : "Uploading"} ${activeSlot.uploadName(activeState.file)}`
                : null
            }
            cancelDisabled={activeState.status === "merging"}
            onUpload={() => uploadSlot(activeKey)}
            onCancel={() => abortRef.current?.abort()}
          />
        </div>
      </Card>
      )}

      {(uploaded("data") || report) && (
        <div className="min-w-0">
          <ValidationCard
            slot={dataSlot}
            uploaded={uploaded("data")}
            busy={running !== null}
            report={report}
            validating={validating}
            confirmed={confirmed}
            confirming={confirming}
            onReplace={(file) => selectFile("data", file)}
            onValidate={validate}
            onConfirm={confirmDetails}
          />
        </div>
      )}

      {confirmed && (uploaded("images") || zipResults.images) && (
        <div className="min-w-0">
          <ZipCheckCard
            title="Photos check"
            description="Validate the photos ZIP to unlock the QR codes."
            icon={Images}
            validatingTitle="Checking the photos"
            validatingDescription="Opening the ZIP and checking every photo inside."
            noun="photo"
            uploaded={uploaded("images") && !built}
            busy={running !== null || zipValidating !== null}
            result={zipResults.images}
            validating={zipValidating === "images"}
            onValidate={() => validateZip("images")}
            onReplace={(file) => selectFile("images", file)}
          />
        </div>
      )}

      {zipResults.images && (uploaded("qr") || zipResults.qr) && (
        <div className="min-w-0">
          <ZipCheckCard
            title="QR codes check"
            description="Validate the QR codes ZIP."
            icon={QrCode}
            validatingTitle="Checking the QR codes"
            validatingDescription="Opening the ZIP and checking every QR code inside."
            noun="QR code"
            uploaded={uploaded("qr") && !built}
            busy={running !== null || zipValidating !== null}
            result={zipResults.qr}
            validating={zipValidating === "qr"}
            onValidate={() => validateZip("qr")}
            onReplace={(file) => selectFile("qr", file)}
          />
        </div>
      )}
      </div>
    </div>
  );
}
