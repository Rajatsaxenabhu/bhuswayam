"use client";

import { Users } from "lucide-react";
import { useEffect, useState } from "react";

import { DataTable, type DataTableColumn } from "@/components/data-table";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CardHeading } from "@/components/workspace/card-heading";
import { getUploadErrorMessage } from "@/services/chunk-upload";
import { loadWorkspaceStudents, type Student } from "@/services/workspace";

const PAGE_SIZES = [10, 25, 50];

const COLUMNS: DataTableColumn<Student>[] = [
  { key: "S.No", header: "S.No", cell: (row) => row["S.No"] },
  { key: "Name", header: "Name", cell: (row) => <span className="font-medium">{row.Name}</span> },
  { key: "RollNo", header: "Roll no.", cell: (row) => row.RollNo },
  { key: "AppNo", header: "Application no.", cell: (row) => row.AppNo },
  { key: "Course_Code", header: "Course code", cell: (row) => row.Course_Code },
  { key: "Course_Name", header: "Course", cell: (row) => row.Course_Name },
  { key: "Internal_Marks", header: "Internal", cell: (row) => row.Internal_Marks },
  { key: "External_Marks", header: "External", cell: (row) => row.External_Marks },
  { key: "Total_Percentage", header: "Total %", cell: (row) => row.Total_Percentage },
  { key: "Medal", header: "Result", cell: (row) => <Badge variant="secondary">{row.Medal}</Badge> },
  { key: "Credits", header: "Credits", cell: (row) => row.Credits },
  { key: "Week", header: "Weeks", cell: (row) => row.Week },
  { key: "Semester", header: "Semester", cell: (row) => row.Semester },
  { key: "Institue_Name", header: "Institute", cell: (row) => row.Institue_Name },
  { key: "Course_Coordinator_Name", header: "Coordinator", cell: (row) => row.Course_Coordinator_Name },
];

interface Result {
  page: number;
  pageSize: number;
  rows: Student[];
  error: string | null;
}

export function StudentTable({ workspaceId }: { workspaceId: number }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [result, setResult] = useState<Result | null>(null);
  const loading = result?.page !== page || result.pageSize !== pageSize;

  useEffect(() => {
    const controller = new AbortController();
    loadWorkspaceStudents(workspaceId, page, pageSize, controller.signal)
      .then((rows) => setResult({ page, pageSize, rows, error: null }))
      .catch((err) => {
        if (!controller.signal.aborted) setResult({ page, pageSize, rows: [], error: getUploadErrorMessage(err) });
      });
    return () => controller.abort();
  }, [workspaceId, page, pageSize]);

  return (
    <Card className="min-w-0 gap-0 rounded-2xl py-0 ring-0 border border-neutral-300 shadow-sm dark:border-neutral-700">
      <CardHeading
        className="border-b border-border"
        icon={Users}
        title="Students"
        description="Student data saved in this workspace."
      />
      <DataTable
        columns={COLUMNS}
        rows={result?.rows ?? []}
        rowKey={(row) => String(row["S.No"])}
        loading={loading}
        emptyMessage={result?.error ?? (page === 1 ? "No student data saved yet." : "No more students.")}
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
