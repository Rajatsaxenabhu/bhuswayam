"use client";

import { Popover } from "@base-ui/react/popover";
import { ChevronDown, ListFilter, X } from "lucide-react";
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { FilterOption, StudentFilterKey, StudentFilters, WorkspaceFilterOptions } from "@/services/workspace";

const FIELDS: { key: StudentFilterKey; label: string }[] = [
  { key: "Course_Name", label: "Course" },
  { key: "Medal", label: "Result" },
  { key: "Institue_Name", label: "Institute" },
  { key: "Week", label: "Weeks" },
];

const SEARCH_FROM = 8;

interface FilterMenuProps {
  label: string;
  options: FilterOption[];
  selected: string[];
  onChange: (values: string[]) => void;
}

function FilterMenu({ label, options, selected, onChange }: FilterMenuProps) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const visible = options.filter((option) => option.value.toLowerCase().includes(needle));

  return (
    <Popover.Root onOpenChange={() => setQuery("")}>
      <Popover.Trigger
        className={cn(
          buttonVariants({ variant: "outline" }),
          "h-9 gap-2 rounded-full px-3.5",
          selected.length > 0 && "border-primary/50 bg-primary/5",
        )}
      >
        {label}
        {selected.length > 0 && <Badge className="h-5 min-w-5 px-1.5 tabular-nums">{selected.length}</Badge>}
        <ChevronDown className="size-4 text-muted-foreground" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" className="z-50">
          <Popover.Popup className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-xl border border-border bg-popover p-2 text-popover-foreground shadow-lg outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95">
            {options.length > SEARCH_FROM && (
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${label.toLowerCase()}`}
                aria-label={`Search ${label.toLowerCase()}`}
              />
            )}
            <ul className="flex max-h-64 flex-col overflow-y-auto">
              {visible.map(({ value: option, count }) => (
                <li key={option}>
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                      checked={selected.includes(option)}
                      onChange={(event) =>
                        onChange(event.target.checked ? [...selected, option] : selected.filter((item) => item !== option))
                      }
                    />
                    <span className="min-w-0 flex-1 break-words">{option}</span>
                    <span className="text-xs text-muted-foreground tabular-nums">{count.toLocaleString()}</span>
                  </label>
                </li>
              ))}
              {visible.length === 0 && <li className="px-2 py-3 text-center text-sm text-muted-foreground">No options</li>}
            </ul>
            {selected.length > 0 && (
              <Button type="button" variant="ghost" size="sm" onClick={() => onChange([])}>
                Clear {label.toLowerCase()}
              </Button>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface StudentFilterBarProps {
  options: WorkspaceFilterOptions | null;
  selected: StudentFilters;
  onChange: (filters: StudentFilters) => void;
}

export function StudentFilterBar({ options, selected, onChange }: StudentFilterBarProps) {
  const active = FIELDS.some(({ key }) => selected[key].length > 0);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-3">
      <span className="flex items-center gap-1.5 pr-1 text-sm text-muted-foreground">
        <ListFilter className="size-4" />
        Filter
      </span>
      {FIELDS.map(({ key, label }) => (
        <FilterMenu
          key={key}
          label={label}
          options={options?.[key] ?? []}
          selected={selected[key]}
          onChange={(values) => onChange({ ...selected, [key]: values })}
        />
      ))}
      {active && (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange({ Course_Name: [], Medal: [], Institue_Name: [], Week: [] })}>
          <X />
          Clear all
        </Button>
      )}
    </div>
  );
}
