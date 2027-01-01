import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import { t } from "@satd/language";
import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/core/utils/cn";



function ToastProvider({ ...props }: ToastPrimitive.Provider.Props) {
  return <ToastPrimitive.Provider {...props} />;
}

function ToastViewport({
  className,
  ...props
}: ToastPrimitive.Viewport.Props) {
  return (
    <ToastPrimitive.Portal data-slot="toast-portal">
      <ToastPrimitive.Viewport
        data-slot="toast-viewport"
        className={cn(
          "pointer-events-none fixed bottom-10 left-1/2 in-[body:has([data-slot=dialog-content][data-open])]:bottom-4 in-[body:has([data-slot=dialog-content][data-open]_[data-slot=play-words])]:bottom-18! isolate z-60 flex w-full max-w-md -translate-x-1/2 flex-col-reverse items-center gap-2 px-4 outline-none",
          className,
        )}
        {...props}
      />
    </ToastPrimitive.Portal>
  );
}

function Toast({ className, ...props }: ToastPrimitive.Root.Props) {
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      className={cn(
        "pointer-events-auto flex min-h-9 max-w-full items-center gap-2 rounded-xl border border-edge bg-popover py-1 pr-1 pl-3 text-sm text-popover-foreground shadow-md transition-opacity duration-150 select-none focus-frame data-ending-style:opacity-0 data-limited:hidden data-starting-style:opacity-0 data-[type=error]:border-destructive/60 [&>svg]:pointer-events-none [&>svg]:shrink-0 [&>svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  );
}

function ToastDescription({
  className,
  ...props
}: ToastPrimitive.Description.Props) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      className={cn("my-1 line-clamp-8 min-w-0 flex-1 text-pretty wrap-anywhere select-text", className)}
      {...props}
    />
  );
}

function ToastAction({ className, ...props }: ToastPrimitive.Action.Props) {
  return (
    <ToastPrimitive.Action
      data-slot="toast-action"
      className={cn(className)}
      render={<Button variant="outline" size="sm" />}
      {...props}
    />
  );
}

function ToastClose({ className, ...props }: ToastPrimitive.Close.Props) {
  return (
    <ToastPrimitive.Close
      data-slot="toast-close"
      aria-label={t("ui.toast.dismiss")}
      aria-hidden={undefined}
      className={cn(className)}
      render={<Button variant="ghost" size="icon-sm" />}
      {...props}
    >
      <XIcon />
    </ToastPrimitive.Close>
  );
}

export {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastViewport,
};
