import type { JSX } from "react";

import type { IToastExtra } from "../../../core/types/toast.type.ts";

import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import { t } from "@satd/language";
import { CircleAlert } from "lucide-react";
import { EToastTone } from "../../../core/enums/toast-tone.enum.ts";
import { Button } from "../../ui/button.tsx";
import { Toast, ToastAction, ToastClose, ToastDescription, ToastViewport } from "../../ui/toast.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The toasts of the editor, over the bottom of the window above the status bar, the newest lowest.
 * Each says what just happened in a line, offers to do something about it when there is something to do,
 * and can be dismissed. One that offers two things has them under what it says.
 * One that says something could not be done carries a mark, and stays until it is dismissed.
 * It shows what the toast manager it stands under holds.
 *
 * The keyboard goes to them as to any other part of the editor, and they wait while it is there.
 *
 * A screen reader is told each of them once: what was done when it has said what it is saying, and what could not be done at once.
 * The latter is told from words of its own, which stay as they are for as long as the toast does, and not by the toast.
 * A toast is a group to it, and no dialog: it asks for nothing.
 *
 * @returns The rendered toasts
 */
function Toaster(): JSX.Element {
  const { toasts } = ToastPrimitive.useToastManager<IToastExtra>();

  return (
    <ToastViewport data-area="toasts" onKeyDown={event => event.key === "F6" && event.preventBaseUIHandler()}>
      {toasts.filter(toast => toast.type === EToastTone.ERROR && toast.transitionStatus !== "ending").map(toast => (
        <p key={`said ${toast.id}`} role="alert" className="sr-only">{toast.description}</p>
      ))}

      {toasts.map(toast => (
        <Toast
          key={toast.id}
          toast={toast}
          role="group"
          aria-modal={undefined}
          aria-label={typeof toast.description === "string" ? toast.description : undefined}
          aria-describedby={undefined}
          aria-live={toast.type === EToastTone.ERROR ? "off" : undefined}
          className={toast.data?.other && "flex-wrap gap-y-0"}
        >
          {toast.type === EToastTone.ERROR && <CircleAlert className="text-destructive" />}
          <ToastDescription />

          {toast.data?.other === undefined
            ? <ToastAction />
            : (
                <div className="order-last flex w-full flex-wrap items-center gap-1 pt-0.5 pb-1.5">
                  <ToastAction />
                  <Button variant="ghost" size="sm" onClick={toast.data.other.run}>{toast.data.other.label}</Button>
                </div>
              )}

          <Tooltip>
            <TooltipTrigger render={<ToastClose />} />
            <TooltipContent side="top">{t("layout.toaster.dismiss")}</TooltipContent>
          </Tooltip>
        </Toast>
      ))}
    </ToastViewport>
  );
}

export default Toaster;
