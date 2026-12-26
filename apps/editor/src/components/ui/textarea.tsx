import type * as React from "react";

import { cn } from "@/core/utils/cn";



function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-12 w-full min-w-0 resize-none rounded-md border border-input bg-stage px-2 py-1 text-xs text-foreground transition-colors placeholder:text-muted-foreground hover:border-muted-foreground/60 focus-frame disabled:cursor-default disabled:opacity-40 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/30 aria-invalid:[--frame-color:var(--destructive)]",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
