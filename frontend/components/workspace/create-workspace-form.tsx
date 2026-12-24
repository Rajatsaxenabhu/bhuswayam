"use client";

import { FolderPlus, Loader } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LoadingOverlay } from "@/components/loading-overlay";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getUploadErrorMessage } from "@/services/chunk-upload";
import { createWorkspace, type Workspace } from "@/services/workspace";

export function CreateWorkspaceForm({
  onCreated,
}: {
  onCreated: (workspace: Workspace) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a workspace name.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const workspace = await createWorkspace({ name, description });
      toast.success("Workspace created");
      onCreated(workspace);
    } catch (err) {
      const message = getUploadErrorMessage(err);
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="shrink-0 grow gap-0 rounded-2xl p-6 ring-0 border border-neutral-300 shadow-sm dark:border-neutral-700">
      <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold">Details</h2>
          <p className="text-sm text-muted-foreground">Shown on the dashboard.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="workspace-name">Name</Label>
          <Input
            id="workspace-name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Convocation 2026 – B.Sc."
            autoComplete="off"
            disabled={submitting}
            aria-invalid={error ? true : undefined}
            className="h-11 rounded-[10px] bg-background px-3"
          />
        </div>

        <div className="flex flex-1 flex-col gap-1.5">
          <Label htmlFor="workspace-description">
            Description <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id="workspace-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this batch for?"
            rows={4}
            disabled={submitting}
            className="min-h-24 flex-1 resize-none rounded-[10px] bg-background px-3 py-2.5"
          />
        </div>

        <Button type="submit" disabled={submitting} className="h-11 w-full rounded-[10px] font-semibold">
          {submitting ? (
            <>
              <Loader className="animate-spin" />
              Creating…
            </>
          ) : (
            "Create workspace"
          )}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Files unlock once the workspace exists.
        </p>
      </form>
      <LoadingOverlay
        open={submitting}
        icon={FolderPlus}
        title="Creating workspace"
        description="Setting up a new workspace for your files."
      />
    </Card>
  );
}
