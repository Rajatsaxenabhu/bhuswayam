"use client";

import { Users } from "lucide-react";
import { useEffect, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CardHeading } from "@/components/workspace/card-heading";
import { DownloadCertificateButton } from "@/components/workspacedetails/download-certificate-button";
import { StudentFilterBar } from "@/components/workspacedetails/student-filters";
import { getUploadErrorMessage } from "@/services/chunk-upload";
import {
  loadWorkspaceStudents,
  NO_FILTERS,
  type Student,
  type StudentFilters,
  type WorkspaceFilterOptions,
} from "@/services/workspace";

const PAGE_SIZES = [10, 25, 50, 100];

// Pinned cells need a solid background so scrolled columns do not show through.
const PINNED = "sm:sticky sm:z-10 bg-card [tr:hover_&]:bg-muted [&:is(th)]:bg-muted";
const NUMBER = "text-right tabular-nums";

function resultTone(result: string) {
  const value = result.toLowerCase();
  if (value.includes("gold")) return "border-yellow-500/40 bg-yellow-500/15 text-yellow-800 dark:text-yellow-300";
  if (value.includes("silver")) return "border-slate-400/50 bg-slate-400/15 text-slate-700 dark:text-slate-300";
  if (value.includes("bronze")) return "border-orange-700/30 bg-orange-700/10 text-orange-800 dark:text-orange-300";
  if (value.includes("fail") || value.includes("absent")) return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
}

function Stacked({ title, note }: { title: string; note: string }) {
  return (
    <span className="flex flex-col">
      <span className="font-medium">{title}</span>
      <span className="text-xs text-muted-foreground">{note}</span>
    </span>
  );
}

// offset is the number of rows on earlier pages, so S.No starts at 1 and continues across pages.
const columns = (offset: number): DataTableColumn<Student>[] => [
  { key: "S.No", header: "S.No", cell: (_, index) => offset + index + 1, className: `${PINNED} left-0 w-16 min-w-16 text-muted-foreground tabular-nums` },
  { key: "Name", header: "Student", cell: (row) => <Stacked title={row.Name} note={row.AppNo} />, className: `${PINNED} left-16 border-r border-border` },
  { key: "RollNo", header: "Roll no.", cell: (row) => row.RollNo, className: "tabular-nums" },
  { key: "Course_Name", header: "Course", cell: (row) => <Stacked title={row.Course_Name} note={row.Course_Code} /> },
  { key: "Internal_Marks", header: "Internal", cell: (row) => row.Internal_Marks, className: NUMBER },
  { key: "External_Marks", header: "External", cell: (row) => row.External_Marks, className: NUMBER },
  { key: "Total_Percentage", header: "Total %", cell: (row) => <span className="font-semibold">{row.Total_Percentage}</span>, className: NUMBER },
  {
    key: "Medal",
    header: "Result",
    cell: (row) => <Badge variant="outline" className={resultTone(String(row.Medal ?? ""))}>{row.Medal}</Badge>,
  },
  { key: "Credits", header: "Credits", cell: (row) => row.Credits, className: NUMBER },
  { key: "Week", header: "Weeks", cell: (row) => row.Week, className: NUMBER },
  { key: "Semester", header: "Semester", cell: (row) => row.Semester },
  { key: "Institue_Name", header: "Institute", cell: (row) => row.Institue_Name },
  { key: "Institue_Code", header: "Institute code", cell: (row) => row.Institue_Code },
  { key: "Course_Coordinator_Name", header: "Coordinator", cell: (row) => row.Course_Coordinator_Name },
  { key: "Photo_Name", header: "Photo file", cell: (row) => row.Photo_Name },
  { key: "QR_Name", header: "QR code", cell: (row) => row.QR_Name ?? "Not assigned" },
  {
    key: "Certificate",
    header: "Certificate",
    cell: (row) =>
      row.Certificate ? (
        <DownloadCertificateButton student={row} />
      ) : (
        <Badge variant="secondary">Not available</Badge>
      ),
  },
];

interface Result {
  page: number;
  pageSize: number;
  filters: StudentFilters;
  rows: Student[];
  error: string | null;
}

export function StudentTable({ workspaceId, options }: { workspaceId: number; options: WorkspaceFilterOptions | null }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [result, setResult] = useState<Result | null>(null);
  const [filters, setFilters] = useState<StudentFilters>(NO_FILTERS);
  const loading = result?.page !== page || result.pageSize !== pageSize || result.filters !== filters;
  const filtered = Object.values(filters).some((values) => values.length > 0);

  useEffect(() => {
    const controller = new AbortController();
    loadWorkspaceStudents(workspaceId, page, pageSize, filters, controller.signal)
      .then((rows) => setResult({ page, pageSize, filters, rows, error: null }))
      .catch((err) => {
        if (!controller.signal.aborted) setResult({ page, pageSize, filters, rows: [], error: getUploadErrorMessage(err) });
      });
    return () => controller.abort();
  }, [workspaceId, page, pageSize, filters]);

  return (
    <Card className="min-w-0 gap-0 rounded-2xl py-0 border border-border bg-card shadow-sm ring-0">
      <CardHeading
        className="border-b border-border"
        icon={Users}
        title="Students"
        description="Student data saved in this workspace."
      />
      <StudentFilterBar
        options={options}
        selected={filters}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
      />
      <DataTable
        columns={columns(result ? (result.page - 1) * result.pageSize : 0)}
        rows={result?.rows ?? []}
        rowKey={(row) => String(row.id)}
        loading={loading}
        emptyMessage={result?.error ?? (page > 1 ? "No more students." : filtered ? "No students match these filters." : "No student data saved yet.")}
        page={page}
        hasNext={result?.rows.length === pageSize}
        onPageChange={setPage}
        pageSize={pageSize}
        pageSizeOptions={PAGE_SIZES}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
    </Card>
  );
}
