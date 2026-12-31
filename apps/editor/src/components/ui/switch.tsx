import { Switch as SwitchPrimitive } from "@base-ui/react/switch";
import { cn } from "@/core/utils/cn";
import { isFieldEnter } from "@/core/utils/keyboard";



function Switch({ className, onKeyDown, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer relative inline-flex h-4 w-7 shrink-0 items-center rounded-full border border-transparent bg-track transition-colors focus-frame [--frame-offset:2px] data-checked:bg-primary-fill data-disabled:cursor-default data-disabled:opacity-40 not-data-disabled:cursor-pointer after:absolute after:inset-x-0 after:-inset-y-[5px]",
        className,
      )}
      onKeyDown={(event) => {
        onKeyDown?.(event);

        // Enter with Control or Command opens the preview, as from every button, and presses no switch.
        if (event.key === "Enter" && !isFieldEnter(event)) {
          event.preventBaseUIHandler();
        }
      }}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-3 translate-x-px rounded-full bg-knob transition-transform data-checked:translate-x-[0.8125rem] data-checked:bg-primary-foreground rtl:-translate-x-px rtl:data-checked:-translate-x-[0.8125rem]"
      />
    </SwitchPrimitive.Root>
  );
}

export { Switch };
