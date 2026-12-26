import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  cell: (row: T, index: number) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
  page: number;
  hasNext: boolean;
  onPageChange: (page: number) => void;
  pageSize: number;
  pageSizeOptions: number[];
  onPageSizeChange: (size: number) => void;
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyMessage = "No data.",
  page,
  hasNext,
  onPageChange,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
}: DataTableProps<T>) {
  return (
    <div className="flex flex-col">
      <div className="*:data-[slot=table-container]:max-h-[65vh] *:data-[slot=table-container]:overflow-auto">
      <Table aria-busy={loading}>
        <TableHeader className="sticky top-0 z-20 bg-muted shadow-[0_1px_0_var(--border)]">
          <TableRow className="hover:bg-transparent">
            {columns.map((column) => (
              <TableHead key={column.key} className={cn("px-4 text-xs font-medium tracking-wider text-muted-foreground uppercase", column.className)}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody className={cn(loading && "opacity-50")}>
          {rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={columns.length} className="h-32 px-4 text-muted-foreground">
                {loading ? (
                  <span role="status" className="flex items-center gap-2">
                    <Spinner />
                    Loading…
                  </span>
                ) : (
                  emptyMessage
                )}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row, index) => (
              <TableRow key={rowKey(row)}>
                {columns.map((column) => (
                  <TableCell key={column.key} className={cn("px-4 py-2.5", column.className)}>
                    {column.cell(row, index)}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
        <div role="group" aria-label="Rows per page" className="flex items-center gap-1">
          <span className="mr-2 text-sm text-muted-foreground">Rows per page</span>
          {pageSizeOptions.map((size) => (
            <Button
              key={size}
              type="button"
              size="sm"
              variant={size === pageSize ? "default" : "outline"}
              aria-pressed={size === pageSize}
              onClick={() => onPageSizeChange(size)}
            >
              {size}
            </Button>
          ))}
        </div>
        <nav aria-label="Table pages" className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground tabular-nums">Page {page}</span>
        <Button type="button" variant="outline" size="sm" disabled={loading || page === 1} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft />
          Previous
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={loading || !hasNext} onClick={() => onPageChange(page + 1)}>
          Next
          <ChevronRight />
        </Button>
        </nav>
      </div>
    </div>
  );
}
