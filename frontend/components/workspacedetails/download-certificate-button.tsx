"use client";

import { Download, Loader } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/services/api";
import { downloadCertificate, type Student } from "@/services/workspace";

export function DownloadCertificateButton({ student }: { student: Student }) {
  const [busy, setBusy] = useState(false);

  async function download() {
    setBusy(true);
    try {
      await downloadCertificate(student.id, `${student.RollNo}_certificate.pdf`);
    } catch (err) {
      toast.error(
        err instanceof ApiError && err.status === 404
          ? "Certificate not found."
          : "Could not download the certificate.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={busy}
      onClick={download}
      aria-label={`Download certificate for ${student.Name}`}
    >
      {busy ? <Loader className="animate-spin" /> : <Download />}
      Download
    </Button>
  );
}
