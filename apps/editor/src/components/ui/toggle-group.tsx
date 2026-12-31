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
        "relative inline-flex h-full min-w-6 flex-1 items-center justify-center rounded-sm px-1.5 text-xs font-medium whitespace-nowrap text-muted-foreground transition-colors select-none not-data-disabled:hover:text-foreground not-data-disabled:not-data-pressed:hover:bg-muted not-data-disabled:not-data-pressed:active:bg-accent focus-frame data-disabled:cursor-default data-disabled:opacity-40 data-pressed:bg-accent data-pressed:text-accent-foreground data-pressed:inset-ring data-pressed:inset-ring-input after:absolute after:inset-x-0 after:-inset-y-0.5 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}

export { ToggleGroup, ToggleGroupItem };
