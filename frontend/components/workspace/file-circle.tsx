"use client";

import {
  Check,
  CircleAlert,
  CloudUpload,
  Lock,
  X,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";

export type SlotStatus = "idle" | "uploading" | "merging" | "done" | "error";

interface FileCircleProps {
  title: string;
  description: string;
  icon: LucideIcon;
  tint: string;
  extensions: string[];
  uploadName: string | null;
  file: File | null;
  onFileChange: (file: File | null) => void;
  locked: boolean;
  status: SlotStatus;
  percent: number;
  error: string | null;
  action?: React.ReactNode;
}

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function FileCircle({
  title,
  description,
  icon: Icon,
  tint,
  extensions,
  uploadName,
  file,
  onFileChange,
  locked,
  status,
  percent,
  error,
  action,
}: FileCircleProps) {
  const [pickError, setPickError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const acceptedLabel = extensions.join(" or ");
  const inProgress = status === "uploading" || status === "merging";
  const canEdit = !locked && (status === "idle" || status === "error");

  function selectFile(selected: File | undefined) {
    if (!selected) return;
    const name = selected.name.toLowerCase();
    if (!extensions.some((ext) => name.endsWith(ext))) {
      setPickError(`Please choose a ${acceptedLabel} file.`);
      return;
    }
    if (selected.size === 0) {
      setPickError("This file is empty.");
      return;
    }
    setPickError(null);
    onFileChange(selected);
  }

  const circleStyle = locked
    ? "cursor-not-allowed border-2 border-dashed border-muted-foreground/20 bg-card/40 text-muted-foreground/40"
    : inProgress
      ? "bg-card text-foreground"
      : file
        ? cn(
            "bg-card bg-linear-to-br ring-2",
            tint,
            status === "done" && "ring-primary",
            status === "error" && "ring-destructive",
            canEdit && "cursor-pointer hover:scale-105",
          )
        : cn(
            "cursor-pointer border-2 border-dashed border-muted-foreground/30 bg-card/60 text-muted-foreground hover:border-primary/60 hover:bg-primary/5 hover:text-primary",
            dragging && "scale-105 border-primary bg-primary/10 text-primary",
          );

  return (
    <div className="flex min-w-0 flex-col items-center gap-4 text-center">
      <input
        ref={inputRef}
        type="file"
        accept={extensions.join(",")}
        className="sr-only"
        tabIndex={-1}
        disabled={!canEdit}
        onChange={(e) => {
          selectFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        disabled={!canEdit}
        aria-label={
          file ? `${title}: ${file.name}. Choose a different file` : `Choose a ${acceptedLabel} file for ${title}`
        }
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          if (!canEdit) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          if (!canEdit) return;
          e.preventDefault();
          setDragging(false);
          selectFile(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "group relative flex size-28 xl:size-36 items-center justify-center rounded-full shadow-sm transition-all duration-200 outline-none focus-visible:ring-4 focus-visible:ring-ring/40",
          circleStyle,
        )}
      >
        {inProgress && (
          <svg
            aria-hidden
            viewBox="0 0 100 100"
            className="absolute inset-0 size-full -rotate-90"
          >
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="5"
              className="stroke-muted"
            />
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              fill="none"
              strokeWidth="5"
              strokeLinecap="round"
              className="stroke-primary transition-[stroke-dashoffset] duration-300"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - percent / 100)}
            />
          </svg>
        )}

        {inProgress ? (
          <span className="flex flex-col items-center leading-none">
            <span className="text-2xl font-semibold tabular-nums">{percent}%</span>
            <span className="pt-1 text-[11px] text-muted-foreground">
              {status === "merging" ? "Merging" : "Uploading"}
            </span>
          </span>
        ) : (
          <Icon className="size-10 xl:size-12" strokeWidth={1.5} />
        )}

        {locked && (
          <span className="absolute right-0 bottom-1 flex size-8 items-center justify-center rounded-full bg-muted text-muted-foreground shadow-sm ring-4 ring-card">
            <Lock className="size-4" />
          </span>
        )}
        {!locked && !file && (
          <span className="absolute right-0 bottom-1 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm ring-4 ring-card transition-transform group-hover:scale-110">
            <CloudUpload className="size-4" />
          </span>
        )}
        {status === "done" && (
          <span className="absolute right-0 bottom-1 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm ring-4 ring-card">
            <Check className="size-4" strokeWidth={3} />
          </span>
        )}
        {status === "error" && (
          <span className="absolute right-0 bottom-1 flex size-8 items-center justify-center rounded-full bg-destructive text-white shadow-sm ring-4 ring-card">
            <CircleAlert className="size-4" />
          </span>
        )}
      </button>

      <div className="flex min-w-0 flex-col gap-0.5">
        <h3 className="font-medium">{title}</h3>
        <p className="text-sm text-muted-foreground">{description}</p>
        <p className="text-xs text-muted-foreground">Accepted: {acceptedLabel}</p>
      </div>

      {action}

      {file && (
        <div className="flex max-w-full items-center gap-1 rounded-lg border border-border bg-background/60 py-1.5 pr-1.5 pl-3 text-left">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium" title={file.name}>
              {file.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {formatBytes(file.size)}
              {uploadName && (
                <>
                  {" · uploads as "}
                  <span className="font-mono">{uploadName}</span>
                </>
              )}
            </p>
          </div>
          {canEdit && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${title} file`}
              onClick={() => onFileChange(null)}
            >
              <X />
            </Button>
          )}
        </div>
      )}

      {(pickError || error) && (
        <p role="alert" className="text-sm text-destructive">
          {pickError ?? error}
        </p>
      )}
    </div>
  );
}
