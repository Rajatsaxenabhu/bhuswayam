import { Download } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { workspaceDownloadUrl } from "@/services/workspace";

interface DownloadWorkspaceButtonProps {
  workspaceId: number;
  variant?: "default" | "outline";
  className?: string;
}

export function DownloadWorkspaceButton({ workspaceId, variant = "outline", className }: DownloadWorkspaceButtonProps) {
  return (
    <a
      href={workspaceDownloadUrl(workspaceId)}
      target="_blank"
      rel="noreferrer"
      className={cn(buttonVariants({ variant }), className)}
    >
      <Download />
      Download workspace
    </a>
  );
}
