import type { IToastAction } from "../core/types/toast.type.ts";

import { vi } from "vitest";

import { showToasts, toastManager } from "../core/toast/toast.helper.ts";



/**
 * @description
 * A toast as the editor asked for it
 */
export interface IAskedToast {

  /**
   * @description
   * What tells the toast from every other
   */
  readonly id: string;

  /**
   * @description
   * What the toast says
   */
  readonly description: string;

  /**
   * @description
   * What the toast is for
   */
  readonly type: string;

  /**
   * @description
   * What the button of the toast is given, when the toast offers to do something
   */
  readonly actionProps?: { readonly children: string; readonly onClick: () => void };

  /**
   * @description
   * What the toast offers beside that, when it offers two things
   */
  readonly data?: { readonly other?: IToastAction };

  /**
   * @description
   * How long the toast stays by itself, in milliseconds
   */
  readonly timeout: number;

  /**
   * @description
   * What is told that the toast is gone, taken up on what it offers or not
   */
  readonly onClose: () => void;
}

/**
 * @description
 * The toasts a test has the editor ask for, and the way to stop taking them
 */
export interface IToastRecording {

  /**
   * @description
   * Every toast asked for so far, in order
   */
  readonly toasts: Array<IAskedToast>;

  /**
   * @description
   * Stop taking the toasts, and have them wait again as they do before the editor shows
   */
  readonly stop: () => void;
}

/**
 * @description
 * Take the toasts the editor asks for in place of what shows them, for a test to read what was said
 * and to take a toast up on what it offers
 *
 * @returns The toasts asked for, and the way to stop taking them
 */
export function recordToasts(): IToastRecording {
  const toasts: Array<IAskedToast> = [];
  const hide = showToasts();
  const spy = vi.spyOn(toastManager, "add").mockImplementation((toast) => {
    toasts.push(toast as IAskedToast);

    return toast.id ?? "";
  });

  return {
    toasts,
    stop: () => {
      spy.mockRestore();
      hide();
    },
  };
}
