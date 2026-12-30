import type * as React from "react";

import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "@/core/utils/cn";



function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-7 w-full min-w-0 rounded-md border border-input bg-stage px-2 text-sm text-foreground transition-colors placeholder:text-muted-foreground hover:border-muted-foreground focus-frame disabled:cursor-default disabled:opacity-40 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/30 aria-invalid:[--frame-color:var(--destructive)]",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
