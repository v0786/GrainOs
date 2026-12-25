"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface SeparatorProps extends React.HTMLAttributes<HTMLHRElement> {
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
}

const Separator = React.forwardRef<HTMLHRElement, SeparatorProps>(({ className, orientation = "horizontal", decorative = true, ...props }, ref) => (
  <hr
    ref={ref}
    aria-orientation={orientation}
    role={decorative ? "separator" : undefined}
    className={cn(
      "shrink-0 border-[#C8C6BE]",
      orientation === "horizontal" ? "h-[px] w-full" : "h-full w-[px]",
      className
    )}
    {...props}
  />
));
Separator.displayName = "Separator";

export { Separator };
