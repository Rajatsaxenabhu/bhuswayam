import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { DashboardView } from "@/components/dashboard/dashboard-view";
import { PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Dashboard | BHU Certificates" };

export default function DashboardPage() {
  return (
    <main className="flex w-full flex-1 flex-col gap-8 py-8 animate-in fade-in slide-in-from-bottom-2 duration-500 motion-reduce:animate-none">
      <PageHeader
        title="Dashboard"
        description="Overview of your workspaces."
        actions={
          <Link href="/workspace" className={buttonVariants()}>
            <Plus />
            New workspace
          </Link>
        }
      />
      <DashboardView />
    </main>
  );
}
