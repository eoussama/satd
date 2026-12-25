import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group";
import { cn } from "@/core/utils/cn";



function ToggleGroup({ className, ...props }: ToggleGroupPrimitive.Props) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      className={cn(
        "flex h-6 w-fit items-center gap-px rounded-md border border-input bg-stage p-px",
        className,
      )}
      {...props}
    />
  );
}

function ToggleGroupItem({ className, ...props }: TogglePrimitive.Props) {
  return (
    <TogglePrimitive
      data-slot="toggle-group-item"
      className={cn(
        "inline-flex h-full min-w-6 flex-1 items-center justify-center rounded-sm px-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none select-none not-data-disabled:hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 data-disabled:cursor-default data-disabled:opacity-40 data-pressed:bg-accent data-pressed:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
