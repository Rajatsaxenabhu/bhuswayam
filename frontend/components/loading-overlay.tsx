"use client";

import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import { type LucideIcon } from "lucide-react";

import {
  AlertDialog,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";
import { Spinner } from "@/components/ui/spinner";

interface LoadingOverlayProps {
  open: boolean;
  title: string;
  description?: string;
  icon?: LucideIcon;
  progress?: number;
  children?: React.ReactNode;
}

export function LoadingOverlay({ open, title, description, icon: Icon, progress, children }: LoadingOverlayProps) {
  return (
    <AlertDialog open={open}>
      <AlertDialogPortal>
        <AlertDialogOverlay className="bg-background/40 supports-backdrop-filter:backdrop-blur-sm dark:bg-background/60" />
        <AlertDialogPrimitive.Popup
          aria-busy
          className="fixed top-1/2 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5 rounded-2xl border border-neutral-300 bg-popover p-8 text-center text-popover-foreground shadow-2xl outline-none duration-200 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 dark:border-neutral-700"
        >
          <div className="relative flex size-16 items-center justify-center">
            <span className="absolute inset-0 animate-ping rounded-full bg-primary/15 motion-reduce:hidden" />
            <span className="relative flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              {Icon ? <Icon className="size-6" /> : <Spinner className="size-6" />}
            </span>
            {Icon && (
              <Spinner className="absolute -right-0.5 -bottom-0.5 size-6 rounded-full bg-popover p-1 text-primary ring-2 ring-popover" />
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <AlertDialogTitle className="text-base">{title}</AlertDialogTitle>
            {description && <AlertDialogDescription>{description}</AlertDialogDescription>}
          </div>

          {progress !== undefined ? (
            <Progress value={progress} className="w-full [&_[data-slot=progress-track]]:h-1.5" />
          ) : (
            <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="ml-auto h-full w-1/3 animate-in rounded-full bg-primary duration-1000 ease-in-out repeat-infinite slide-in-from-left-[300%] motion-reduce:animate-none" />
            </div>
          )}
          {children}
        </AlertDialogPrimitive.Popup>
      </AlertDialogPortal>
    </AlertDialog>
  );
}
