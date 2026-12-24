import type { Metadata } from "next";

import { PageBackdrop } from "@/components/page-backdrop";
import { PageHeader } from "@/components/page-header";
import { WorkspaceFlow } from "@/components/workspace/workspace-flow";

export const metadata: Metadata = { title: "Workspace | BHU Certificates" };

export default function WorkspacePage() {
  return (
    <>
      <PageBackdrop />
      <main data-app-shell className="flex min-h-0 flex-1 flex-col gap-8 py-8 lg:-mx-[5vw] lg:gap-4 lg:py-4 animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
        <PageHeader
          title="Workspace"
          description="Create a workspace, then upload its files."
        />
        <WorkspaceFlow />
      </main>
    </>
  );
}
