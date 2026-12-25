import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@/core/utils/cn";



function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer inline-flex h-4 w-7 shrink-0 items-center rounded-full border border-transparent bg-input transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 data-checked:bg-primary data-disabled:cursor-default data-disabled:opacity-40 not-data-disabled:cursor-pointer",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-3 translate-x-px rounded-full bg-foreground transition-transform data-checked:translate-x-[0.8125rem] data-checked:bg-primary-foreground"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
