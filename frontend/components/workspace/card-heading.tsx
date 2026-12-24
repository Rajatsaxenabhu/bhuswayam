import { type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface CardHeadingProps {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export function CardHeading({ icon: Icon, title, description, badge, action, className }: CardHeadingProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-4 px-6 py-5", className)}>
      <div className="flex min-w-0 items-center gap-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/50 text-foreground">
          <Icon className="size-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-semibold tracking-tight">{title}</h2>
            {badge}
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}
