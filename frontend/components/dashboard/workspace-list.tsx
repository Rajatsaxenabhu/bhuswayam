"use client";

import { ArrowRight, Briefcase, CalendarClock, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatDateTime } from "@/lib/format";
import type { Workspace } from "@/services/workspace";

const PAGE_SIZE = 5;

export function WorkspaceList({ workspaces }: { workspaces: Workspace[] }) {
  const [page, setPage] = useState(0);
  const pageCount = Math.max(Math.ceil(workspaces.length / PAGE_SIZE), 1);
  const current = Math.min(page, pageCount - 1);
  const start = current * PAGE_SIZE;
  const visible = workspaces.slice(start, start + PAGE_SIZE);

  return (
    <Card className="rounded-2xl">
      <CardHeader className="border-b border-border">
        <CardTitle className="flex items-center gap-2">
          Workspaces
          <Badge variant="secondary">{workspaces.length.toLocaleString()}</Badge>
        </CardTitle>
        <CardDescription>Most recently updated first. Open one to load it.</CardDescription>
      </CardHeader>

      <CardContent>
        {visible.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            No workspaces yet. Create one to get started.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {visible.map((item) => (
              <li key={item.id}>
                <Link
                  href={`/workspacedetails?id=${item.id}`}
                  className="group flex items-center gap-4 rounded-xl border border-border p-3 transition-colors outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/50">
                    <Briefcase className="size-4" />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{item.name}</span>
                    <span className="truncate text-muted-foreground">
                      {item.description ?? "No description"}
                    </span>
                  </span>
                  <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                    <CalendarClock className="size-3.5" />
                    {formatDateTime(item.createdAt)}
                  </span>
                  <span className="flex shrink-0 items-center gap-1 font-medium">
                    Load
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {workspaces.length > PAGE_SIZE && (
        <CardFooter className="justify-between gap-4">
          <p className="text-muted-foreground tabular-nums">
            {start + 1}–{start + visible.length} of {workspaces.length.toLocaleString()}
          </p>
          <nav aria-label="Workspace pages" className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
            >
              <ChevronLeft />
              Previous
            </Button>
            <span className="text-muted-foreground tabular-nums">
              {current + 1} / {pageCount}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={current === pageCount - 1}
              onClick={() => setPage(current + 1)}
            >
              Next
              <ChevronRight />
            </Button>
          </nav>
        </CardFooter>
      )}
    </Card>
  );
}
