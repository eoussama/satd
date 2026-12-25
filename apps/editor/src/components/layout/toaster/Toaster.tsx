import type { JSX } from "react";

import { Toast as ToastPrimitive } from "@base-ui/react/toast";
import { CircleAlert } from "lucide-react";
import { EToastTone } from "../../../core/enums/toast-tone.enum.ts";
import { Toast, ToastAction, ToastClose, ToastDescription, ToastViewport } from "../../ui/toast.tsx";



/**
 * @description
 * The toasts of the editor, over the bottom of the window above the status bar, the newest lowest.
 * Each says what just happened in a line, offers to do something about it when there is something to do,
 * and can be dismissed. One that says something could not be done carries a mark, and stays until it is dismissed.
 * It shows what the toast manager it stands under holds.
 *
 * @returns The rendered toasts
 */
function Toaster(): JSX.Element {
  const { toasts } = ToastPrimitive.useToastManager();

  return (
    <ToastViewport>
      {toasts.map(toast => (
        <Toast key={toast.id} toast={toast}>
          {toast.type === EToastTone.ERROR && <CircleAlert className="text-destructive" />}
          <ToastDescription />
          <ToastAction />
          <ToastClose />
        </Toast>
      ))}
    </ToastViewport>
  );
}

export default Toaster;
