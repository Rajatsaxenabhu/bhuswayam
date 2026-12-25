import type { Metadata } from "next";
import { Suspense } from "react";

import { PageBackdrop } from "@/components/page-backdrop";
import { PageHeader } from "@/components/page-header";
import { Spinner } from "@/components/ui/spinner";
import { WorkspaceFlow } from "@/components/workspace/workspace-flow";

export const metadata: Metadata = { title: "Workspace | BHU Certificates" };

type SearchParams = Promise<{ id?: string }>;

async function WorkspaceLoader({ searchParams }: { searchParams: SearchParams }) {
  const id = Number((await searchParams).id);
  const loadId = Number.isInteger(id) && id > 0 ? id : undefined;

  return <WorkspaceFlow key={loadId ?? "new"} loadId={loadId} />;
}

export default function WorkspacePage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <PageBackdrop />
      <main data-app-shell className="flex min-h-0 flex-1 flex-col gap-8 py-8 lg:-mx-[5vw] lg:gap-4 lg:py-4 animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
        <PageHeader
          title="Workspace"
          description="Create a workspace, then upload its files."
        />
        <Suspense
          fallback={
            <div role="status" className="flex flex-1 items-center justify-center gap-3 py-16 text-muted-foreground">
              <Spinner />
              Loading workspace…
            </div>
          }
        >
          <WorkspaceLoader searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
