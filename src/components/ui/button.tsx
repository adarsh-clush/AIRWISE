import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-emerald-500 text-slate-950 hover:bg-emerald-400 active:bg-emerald-600 font-semibold shadow-sm",
        secondary:
          "bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700/80",
        outline:
          "border border-slate-700 bg-transparent text-slate-200 hover:bg-slate-800/70 hover:text-white",
        ghost:
          "bg-transparent text-slate-300 hover:bg-slate-800/60 hover:text-white",
        destructive:
          "bg-rose-600/90 text-white hover:bg-rose-500",
        teal:
          "bg-teal-500/15 text-teal-300 border border-teal-500/35 hover:bg-teal-500/25",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-5 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
