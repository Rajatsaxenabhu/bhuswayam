"use client";

import { ArrowDownWideNarrow, ArrowRight, ArrowUpNarrowWide, CalendarClock, ChevronLeft, ChevronRight, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DownloadWorkspaceButton } from "@/components/download-workspace-button";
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
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/format";
import type { Workspace } from "@/services/workspace";

const PAGE_SIZE = 5;

export function WorkspaceList({ workspaces }: { workspaces: Workspace[] }) {
  const [page, setPage] = useState(0);
  const [query, setQuery] = useState("");
  const [newestFirst, setNewestFirst] = useState(true);
  const needle = query.trim().toLowerCase();
  const matches = workspaces
    .filter((item) => `${item.name} ${item.description ?? ""}`.toLowerCase().includes(needle))
    .sort((a, b) => (newestFirst ? -1 : 1) * (a.createdAt.getTime() - b.createdAt.getTime()));
  const SortIcon = newestFirst ? ArrowDownWideNarrow : ArrowUpNarrowWide;
  const pageCount = Math.max(Math.ceil(matches.length / PAGE_SIZE), 1);
  const current = Math.min(page, pageCount - 1);
  const start = current * PAGE_SIZE;
  const visible = matches.slice(start, start + PAGE_SIZE);

  return (
    <Card className="min-w-0 rounded-2xl bg-card/80 backdrop-blur">
      <CardHeader className="border-b border-border">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle className="flex items-center gap-2">
              Workspaces
              <Badge variant="secondary">{workspaces.length.toLocaleString()}</Badge>
            </CardTitle>
            <CardDescription>Sorted by creation date. Open one to load it.</CardDescription>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
              placeholder="Search workspaces"
              aria-label="Search workspaces"
              className="h-9 rounded-full pl-9"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-full px-3"
            title="Change creation date order"
            onClick={() => {
              setNewestFirst(!newestFirst);
              setPage(0);
            }}
          >
            <SortIcon />
            {newestFirst ? "Newest first" : "Oldest first"}
          </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {visible.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-muted-foreground">
            {needle ? "No workspaces match your search." : "No workspaces yet. Create one to get started."}
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-xl border border-border">
            {visible.map((item, index) => (
              <li
                key={item.id}
                className="flex flex-col animate-in fade-in slide-in-from-left-2 fill-mode-both sm:flex-row sm:items-center duration-300 motion-reduce:animate-none"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <Link
                  href={`/workspacedetails?id=${item.id}`}
                  className="group relative flex min-w-0 flex-1 items-center gap-4 p-4 transition-colors outline-none hover:bg-primary/5 focus-visible:bg-primary/10"
                >
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 w-0.5 origin-center scale-y-0 bg-primary transition-transform duration-300 group-hover:scale-y-100 group-focus-visible:scale-y-100 motion-reduce:transition-none"
                  />
                  <span
                    aria-hidden
                    className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-linear-to-br from-primary/15 to-amber-400/15 text-base font-semibold text-primary uppercase"
                  >
                    {Array.from(item.name)[0]}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate font-medium">{item.name}</span>
                    <span className="truncate text-muted-foreground">
                      {item.description ?? "No description"}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground sm:hidden">
                      <CalendarClock className="size-3.5 shrink-0" />
                      <span className="truncate">{formatDateTime(item.createdAt)}</span>
                    </span>
                  </span>
                  <span className="hidden shrink-0 items-center gap-1.5 text-xs text-muted-foreground tabular-nums sm:flex">
                    <CalendarClock className="size-3.5" />
                    {formatDateTime(item.createdAt)}
                  </span>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border transition-all duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none">
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                </Link>
                {item.built && (
                  <DownloadWorkspaceButton workspaceId={item.id} className="mx-4 mb-4 shrink-0 sm:mr-4 sm:mb-0 sm:ml-0" />
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      {matches.length > PAGE_SIZE && (
        <CardFooter className="mt-auto justify-between gap-4">
          <p className="text-muted-foreground tabular-nums">
            {start + 1}–{start + visible.length} of {matches.length.toLocaleString()}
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
