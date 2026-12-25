import { useEffect } from "react";

import { showToasts } from "../core/toast/toast.helper.ts";



/**
 * @description
 * Show the toasts of the editor for as long as the editor shows, those asked for before it did among them.
 * It is used once, at the top of the editor, over what holds the toasts:
 * what is over it starts last, once the toaster is there to show what is added.
 */
export function useToasts(): void {
  useEffect(() => showToasts(), []);
}
