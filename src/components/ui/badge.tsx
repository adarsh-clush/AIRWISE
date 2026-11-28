import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        neutral: "border-slate-700 bg-slate-800/80 text-slate-300",
        emerald: "border-emerald-500/35 bg-emerald-500/15 text-emerald-300",
        teal: "border-teal-500/35 bg-teal-500/15 text-teal-300",
        lime: "border-lime-400/35 bg-lime-400/15 text-lime-300",
        amber: "border-amber-500/35 bg-amber-500/15 text-amber-300",
        orange: "border-orange-500/35 bg-orange-500/15 text-orange-300",
        rose: "border-rose-500/35 bg-rose-500/15 text-rose-300",
        purple: "border-purple-500/35 bg-purple-500/15 text-purple-300",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}
