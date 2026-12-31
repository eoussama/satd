import type { VariantProps } from "class-variance-authority";

import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva } from "class-variance-authority";
import { cn } from "@/core/utils/cn";



const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors select-none focus-frame data-disabled:cursor-default data-disabled:opacity-40 data-disabled:focus-visible:opacity-70 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary-fill bg-clip-border text-primary-foreground [--frame-offset:2px] not-data-disabled:hover:bg-primary-fill/90 not-data-disabled:active:bg-primary-fill/82",
        outline:
          "border-input bg-transparent text-foreground not-data-disabled:hover:bg-muted not-data-disabled:active:bg-accent aria-expanded:bg-muted",
        ghost:
          "text-muted-foreground not-data-disabled:hover:bg-muted not-data-disabled:hover:text-foreground not-data-disabled:active:bg-accent aria-expanded:bg-muted aria-expanded:text-foreground aria-pressed:border-input aria-pressed:text-foreground",
        tool:
          "bg-clip-border text-muted-foreground not-data-disabled:hover:bg-muted not-data-disabled:hover:text-foreground not-data-disabled:active:bg-accent aria-pressed:bg-primary-fill aria-pressed:text-primary-foreground aria-pressed:[--frame-offset:2px] aria-pressed:not-data-disabled:hover:bg-primary-fill/90 aria-pressed:not-data-disabled:hover:text-primary-foreground aria-pressed:not-data-disabled:active:bg-primary-fill/82",
        destructive:
          "border-destructive bg-destructive/15 text-destructive-foreground not-data-disabled:hover:bg-destructive/25 not-data-disabled:active:bg-destructive/35",
      },
      size: {
        "default": "h-7 gap-1.5 px-2.5",
        "sm": "h-6 gap-1 px-2 text-xs",
        "icon": "size-7",
        "icon-sm": "size-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
