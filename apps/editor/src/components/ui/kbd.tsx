import type * as React from "react";

import { cn } from "@/core/utils/cn";



function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "pointer-events-none inline-flex h-4 min-w-4 items-center justify-center rounded-sm bg-muted px-1 font-sans text-[0.6875rem] font-medium text-muted-foreground tabular-nums select-none",
        className,
      )}
      {...props}
    />
  );
}

export { Kbd };
