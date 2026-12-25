import type { JSX, ReactNode } from "react";

import { Toast } from "@base-ui/react/toast";
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { notify, toastManager } from "../core/toast/toast.helper.ts";
import { useToasts } from "./toasts.hook.ts";



/**
 * @description
 * Stand what reads the toasts under the toast manager of the editor
 *
 * @param props - What it wraps
 * @param props.children - What reads the toasts
 * @returns The provider around it
 */
function Provider(props: { children: ReactNode }): JSX.Element {
  return <Toast.Provider toastManager={toastManager}>{props.children}</Toast.Provider>;
}

/**
 * @description
 * Read what the toasts that show say
 *
 * @returns Reads what each toast says, as they are when it is called
 */
function read(): () => Array<unknown> {
  const { result } = renderHook(() => Toast.useToastManager(), { wrapper: Provider });

  return () => result.current.toasts.filter(toast => toast.transitionStatus !== "ending").map(toast => toast.description);
}

describe("useToasts", () => {
  afterEach(() => {
    act(() => toastManager.close());
  });

  it("should show the toasts asked for before the editor showed, and the ones asked for after", () => {
    const toasts = read();

    act(() => void notify("Before"));

    expect(toasts()).toEqual([]);

    const { unmount } = renderHook(() => useToasts());

    act(() => void notify("After"));

    expect(toasts()).toEqual(["After", "Before"]);

    unmount();
  });

  it("should have the toasts wait again once the editor is gone", () => {
    const toasts = read();

    renderHook(() => useToasts()).unmount();
    act(() => void notify("Later"));

    expect(toasts()).toEqual([]);

    renderHook(() => useToasts()).unmount();
    act(() => toastManager.close());
  });
});
