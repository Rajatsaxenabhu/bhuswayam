import { FileSpreadsheet, Images, QrCode, type LucideIcon } from "lucide-react";

export type SlotKey = "data" | "images" | "qr";

export interface SlotConfig {
  key: SlotKey;
  step: number;
  title: string;
  shortTitle: string;
  description: string;
  icon: LucideIcon;
  tint: string;
  extensions: string[];
  uploadName: (file: File) => string;
}

function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot === -1 ? "" : filename.slice(dot).toLowerCase();
}

export const SLOTS: SlotConfig[] = [
  {
    key: "data",
    step: 1,
    title: "CSV or Excel file",
    shortTitle: "Data",
    description: "Student data used to generate the certificates.",
    icon: FileSpreadsheet,
    tint: "from-emerald-500/25 to-emerald-500/5 text-emerald-600 ring-emerald-500/25 dark:text-emerald-400",
    extensions: [".csv", ".xlsx"],
    uploadName: (file) => `user_detail${extensionOf(file.name)}`,
  },
  {
    key: "images",
    step: 2,
    title: "User images (ZIP)",
    shortTitle: "Images",
    description: "A ZIP archive with the student photos.",
    icon: Images,
    tint: "from-sky-500/25 to-sky-500/5 text-sky-600 ring-sky-500/25 dark:text-sky-400",
    extensions: [".zip"],
    uploadName: () => "student.zip",
  },
  {
    key: "qr",
    step: 3,
    title: "QR codes (ZIP)",
    shortTitle: "QR codes",
    description: "A ZIP archive with the QR code images.",
    icon: QrCode,
    tint: "from-violet-500/25 to-violet-500/5 text-violet-600 ring-violet-500/25 dark:text-violet-400",
    extensions: [".zip"],
    uploadName: () => "user_qr.zip",
  },
];

export function renameForUpload(file: File, slot: SlotConfig): File {
  return new File([file], slot.uploadName(file), {
    type: file.type,
    lastModified: file.lastModified,
  });
}
