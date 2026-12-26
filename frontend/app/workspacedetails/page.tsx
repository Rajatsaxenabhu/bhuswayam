import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";
import { WorkspaceDetailsView } from "@/components/workspacedetails/workspace-details-view";

export const metadata: Metadata = { title: "Workspace details | BHU Certificates" };

type SearchParams = Promise<{ id?: string }>;

async function DetailsLoader({ searchParams }: { searchParams: SearchParams }) {
  const id = Number((await searchParams).id);
  if (!Number.isInteger(id) || id <= 0) redirect("/dashboard");

  return <WorkspaceDetailsView key={id} workspaceId={id} />;
}

export default function WorkspaceDetailsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="flex min-w-0 flex-1 flex-col gap-6 py-6 lg:py-8 animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
      <Suspense
        fallback={
          <div role="status" className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
            <Spinner />
            Loading workspace…
          </div>
        }
      >
        <DetailsLoader searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
