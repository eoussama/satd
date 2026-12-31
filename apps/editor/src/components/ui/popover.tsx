import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { cn } from "@/core/utils/cn";
import { usePopupFocus } from "@/hooks/popup-focus.hook";



function Popover({ ...props }: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />;
}

function PopoverTrigger({ ...props }: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverContent({
  className,
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  anchor,
  initialFocus,
  finalFocus,
  ...props
}: Omit<PopoverPrimitive.Popup.Props, "ref">
  & Pick<
    PopoverPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "anchor"
  >) {
  const focus = usePopupFocus(initialFocus, finalFocus);

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        anchor={anchor}
        collisionPadding={4}
        // In a window too small for it on any side of its anchor it stays in the window, over the anchor
        sticky
        className="isolate z-50"
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={cn(
            "z-50 flex max-h-(--available-height) max-w-[calc(100vw-0.5rem)] flex-col overflow-auto rounded-xl border border-edge bg-popover p-2 text-sm text-popover-foreground shadow-md outline-none",
            className,
          )}
          {...props}
          {...focus}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

export { Popover, PopoverContent, PopoverTrigger };
