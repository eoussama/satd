import type * as React from "react";

import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { t } from "@satd/language";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { stayInside } from "@/core/dialog/focus.helper";
import { cn } from "@/core/utils/cn";
import { usePopupFocus } from "@/hooks/popup-focus.hook";



function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />;
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }: DialogPrimitive.Portal.Props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ...props
}: DialogPrimitive.Backdrop.Props) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-veil transition-opacity duration-100 in-data-command-menu-open:opacity-0 data-ending-style:opacity-0 data-starting-style:opacity-0",
        className,
      )}
      onMouseDown={stayInside}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  overlayClassName,
  showCloseButton = true,
  initialFocus,
  finalFocus,
  ...props
}: Omit<DialogPrimitive.Popup.Props, "ref"> & {
  overlayClassName?: string;
  showCloseButton?: boolean;
}) {
  const focus = usePopupFocus(initialFocus, finalFocus);

  return (
    <DialogPortal>
      <DialogOverlay className={overlayClassName} />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          "fixed left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] dialog-place -translate-x-1/2 -translate-y-1/2 gap-3 rounded-xl border border-edge bg-popover p-4 text-sm text-popover-foreground shadow-md transition-opacity duration-100 outline-none in-data-command-menu-open:opacity-0 data-ending-style:opacity-0 data-starting-style:opacity-0 sm:max-w-sm",
          className,
        )}
        {...props}
        {...focus}
      >
        {children}
        {showCloseButton && (
          <Tooltip>
            <TooltipTrigger
              render={(
                <DialogPrimitive.Close
                  data-slot="dialog-close"
                  render={(
                    <Button
                      variant="ghost"
                      className="absolute top-2.5 right-2.5"
                      size="icon"
                    />
                  )}
                />
              )}
            >
              <XIcon />
              <span className="sr-only">{t("ui.dialog.close")}</span>
            </TooltipTrigger>
            <TooltipContent>{t("ui.dialog.close")}</TooltipContent>
          </Tooltip>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-1.5", className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("flex flex-wrap justify-end gap-2", className)}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("text-sm leading-5 font-semibold", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: DialogPrimitive.Description.Props) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
