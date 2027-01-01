import type { JSX, ReactNode } from "react";

import { Toast } from "@base-ui/react/toast";
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TOAST_ACTION_DURATION, TOAST_DURATION } from "../consts/toast.const.ts";
import { EToastTone } from "../enums/toast-tone.enum.ts";
import { dismissToast, notify, showToasts, toastManager } from "./toast.helper.ts";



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
 * Read the toasts the manager holds, as what shows them does
 *
 * @returns The toasts as they are now
 */
function read(): () => ReturnType<typeof Toast.useToastManager>["toasts"] {
  const { result } = renderHook(() => Toast.useToastManager(), { wrapper: Provider });

  return () => result.current.toasts.filter(toast => toast.transitionStatus !== "ending");
}

describe("the toasts of the editor", () => {
  let hide: () => void = () => {};

  beforeEach(() => {
    hide = showToasts();
  });

  afterEach(() => {
    act(() => toastManager.close());
    hide();
  });

  it("should keep a toast asked for before the editor shows, and add it once it does", () => {
    const toasts = read();

    hide();
    act(() => void notify("Speedometer could not be opened"));

    expect(toasts()).toEqual([]);

    act(() => {
      hide = showToasts();
    });

    expect(toasts().map(toast => toast.description)).toEqual(["Speedometer could not be opened"]);
  });

  it("should say that something was done, quietly and for a moment", () => {
    const toasts = read();

    act(() => void notify("Settings imported"));

    expect(toasts()).toHaveLength(1);
    expect(toasts()[0]).toMatchObject({ description: "Settings imported", type: EToastTone.INFO, timeout: TOAST_DURATION });
    expect(toasts()[0]?.actionProps).toBeUndefined();
  });

  it("should say that something went wrong at once, and until it is dismissed", () => {
    const toasts = read();

    act(() => void notify("The file cannot be read", { tone: EToastTone.ERROR }));

    expect(toasts()[0]).toMatchObject({ type: EToastTone.ERROR, timeout: 0 });
  });

  it("should offer to do something for longer, and go as it is taken up on it", () => {
    const toasts = read();
    const run = vi.fn();

    act(() => void notify("Deleted Logo", { action: { label: "Undo", run } }));

    expect(toasts()[0]).toMatchObject({ timeout: TOAST_ACTION_DURATION, actionProps: { children: "Undo" } });

    act(() => toasts()[0]?.actionProps?.onClick?.({} as never));

    expect(run).toHaveBeenCalledOnce();
    expect(toasts()).toEqual([]);
  });

  it("should give each toast an id of its own, by which it is taken away", () => {
    const toasts = read();
    let first = "";
    let second = "";

    act(() => {
      first = notify("One");
      second = notify("Two");
    });

    expect(first).not.toBe(second);

    act(() => dismissToast(first));

    expect(toasts().map(toast => toast.id)).toEqual([second]);
  });

  it("should tell once it is gone that it was not taken up on what it offers, and not when it was", () => {
    const toasts = read();
    const onExpire = vi.fn();
    const run = vi.fn();

    act(() => void notify("Deleted Hud", { action: { label: "Undo", run }, onExpire }));
    act(() => toasts()[0]?.actionProps?.onClick?.({} as never));

    expect(run).toHaveBeenCalledOnce();
    expect(onExpire).not.toHaveBeenCalled();

    let id = "";

    act(() => {
      id = notify("Deleted Menu", { action: { label: "Undo", run }, onExpire });
    });
    act(() => dismissToast(id));

    expect(onExpire).toHaveBeenCalledOnce();
  });

  it("should stay for as long as it is told to", () => {
    const toasts = read();

    act(() => void notify("You can leave a tip", { action: { label: "Leave a tip", run: vi.fn() }, duration: 15_000 }));

    expect(toasts()[0]?.timeout).toBe(15_000);
  });

  it("should go as another one comes, where it gives way to others, and not stay out of sight behind them", () => {
    const toasts = read();
    const onExpire = vi.fn();

    act(() => void notify("Settings imported"));
    act(() => void notify("You can leave a tip", { givesWay: true, onExpire }));

    expect(toasts().map(toast => toast.description)).toEqual(["You can leave a tip", "Settings imported"]);
    expect(onExpire).not.toHaveBeenCalled();

    act(() => void notify("Saved to hud.satd.json"));

    expect(toasts().map(toast => toast.description)).toEqual(["Saved to hud.satd.json", "Settings imported"]);
    expect(onExpire).toHaveBeenCalledOnce();

    act(() => void notify("Duplicated as Hud 2"));

    expect(toasts()).toHaveLength(3);
  });
});
