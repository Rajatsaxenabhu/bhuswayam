"use client";

import { Download, Loader } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { getUploadErrorMessage } from "@/services/chunk-upload";
import { downloadDummyCsv } from "@/services/workspace";

export function SampleCsvButton() {
  const [downloading, setDownloading] = useState(false);

  async function handleClick() {
    setDownloading(true);
    try {
      await downloadDummyCsv();
    } catch (err) {
      toast.error(getUploadErrorMessage(err));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={downloading}
      onClick={handleClick}
      className="gap-1.5"
    >
      {downloading ? <Loader className="animate-spin" /> : <Download />}
      Download sample CSV
    </Button>
  );
}
