import type { Metadata } from "next";

import { CertificateWorkspace } from "@/components/certificate-workspace";

export const metadata: Metadata = { title: "Workspace | BHU Certificates" };

export default function WorkspacePage() {
  return (
    <main className="flex w-full flex-1 flex-col gap-8 py-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Workspace</h1>
        <p className="text-muted-foreground">
          Enter the student details and generate a certificate.
        </p>
      </div>
      <CertificateWorkspace />
    </main>
  );
}
