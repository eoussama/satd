import type { JSX } from "react";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TOAST_ACTION_DURATION, TOAST_DURATION, TOAST_LIMIT } from "../../../core/consts/toast.const.ts";
import { EToastTone } from "../../../core/enums/toast-tone.enum.ts";
import { dismissToast, notify, showToasts, toastManager } from "../../../core/toast/toast.helper.ts";
import { ToastProvider } from "../../ui/toast.tsx";
import Toaster from "./Toaster.tsx";



/**
 * @description
 * Find the toasts that show, which leaves out one that is on its way out
 *
 * @returns What each of them says
 */
function shown(): Array<string> {
  return [...document.querySelectorAll("[data-slot=toast]:not([data-ending-style]) [data-slot=toast-description]")].map(toast => toast.textContent);
}

/**
 * @description
 * Render the toaster under the toast manager of the editor, as the editor does
 *
 * @returns The rendered toaster
 */
function Subject(): JSX.Element {
  return (
    <ToastProvider toastManager={toastManager} limit={TOAST_LIMIT}>
      <Toaster />
    </ToastProvider>
  );
}

describe("the toaster", () => {
  let hide: () => void = () => {};

  beforeEach(() => {
    hide = showToasts();
  });

  afterEach(() => {
    act(() => toastManager.close());
    hide();
    vi.useRealTimers();
  });

  it("should show nothing until something is said", () => {
    render(<Subject />);

    expect(shown()).toEqual([]);
  });

  it("should show what a toast says, with a button that dismisses it", () => {
    render(<Subject />);

    act(() => void notify("Settings imported"));

    expect(shown()).toEqual(["Settings imported"]);

    fireEvent.click(screen.getByLabelText("Dismiss"));

    expect(shown()).toEqual([]);
  });

  it("should be called by what it says, and tell a screen reader once of what could not be done, whoever goes into the toast and out of it", () => {
    render(<Subject />);

    act(() => void notify("Settings imported"));
    act(() => void notify("The file could not be read", { tone: EToastTone.ERROR }));

    const said = screen.getByRole("alert");
    const toast = screen.getByRole("group", { name: "The file could not be read" });

    expect(screen.getByRole("group", { name: "Settings imported" })).toBeDefined();
    expect(said.textContent).toBe("The file could not be read");
    expect(toast.getAttribute("aria-live")).toBe("off");

    fireEvent.keyDown(window, { key: "F6" });
    fireEvent.blur(toast);

    expect(screen.getAllByRole("alert")).toEqual([said]);
  });

  it("should take a toast out of the page once it is gone", async () => {
    render(<Subject />);

    act(() => void notify("Settings imported"));
    fireEvent.click(screen.getByLabelText("Dismiss"));

    await waitFor(() => expect(document.querySelector("[data-slot=toast]")).toBeNull());
  });

  it("should take a toast away by itself after a moment", () => {
    vi.useFakeTimers();
    render(<Subject />);

    act(() => void notify("Settings imported"));
    act(() => void vi.advanceTimersByTime(TOAST_DURATION - 100));

    expect(shown()).toEqual(["Settings imported"]);

    act(() => void vi.advanceTimersByTime(200));

    expect(shown()).toEqual([]);
  });

  it("should offer what a toast offers to do, do it once, and take the toast away", () => {
    const run = vi.fn();

    render(<Subject />);
    act(() => void notify("Deleted Logo", { action: { label: "Undo", run } }));
    fireEvent.click(screen.getByRole("button", { name: "Undo" }));

    expect(run).toHaveBeenCalledOnce();
    expect(shown()).toEqual([]);
  });

  it("should offer two things under what the toast says, either of which takes it away, and dismiss it beside that", () => {
    const [leave, never, onExpire] = [vi.fn(), vi.fn(), vi.fn()];
    const ask = (): void => void notify("You can leave a tip", { action: { label: "Leave a tip", run: leave }, other: { label: "Don't remind me", run: never }, onExpire });

    render(<Subject />);
    act(ask);

    expect(Array.from(document.querySelectorAll("[data-slot=toast] button"), button => button.getAttribute("aria-label") ?? button.textContent)).toEqual(["Leave a tip", "Don't remind me", "Dismiss"]);

    fireEvent.click(screen.getByRole("button", { name: "Don't remind me" }));

    expect(never).toHaveBeenCalledOnce();
    expect(shown()).toEqual([]);

    act(ask);
    fireEvent.click(screen.getAllByRole("button", { name: "Leave a tip" }).at(0)!);

    expect(leave).toHaveBeenCalledOnce();
    expect(shown()).toEqual([]);
    expect(onExpire).not.toHaveBeenCalled();

    act(ask);
    fireEvent.click(screen.getAllByLabelText("Dismiss").at(0)!);

    expect(shown()).toEqual([]);
    expect(onExpire).toHaveBeenCalledOnce();
    expect([leave, never].map(({ mock }) => mock.calls.length)).toEqual([1, 1]);
  });

  it("should offer nothing in a toast that has nothing to offer", () => {
    render(<Subject />);
    act(() => void notify("Settings imported"));

    expect(document.querySelector("[data-slot=toast-action]")).toBeNull();
  });

  it("should leave a toast that offers something up for longer", () => {
    vi.useFakeTimers();
    render(<Subject />);

    act(() => void notify("Deleted Logo", { action: { label: "Undo", run: vi.fn() } }));
    act(() => void vi.advanceTimersByTime(TOAST_DURATION + 1000));

    expect(shown()).toEqual(["Deleted Logo"]);

    act(() => void vi.advanceTimersByTime(TOAST_ACTION_DURATION));

    expect(shown()).toEqual([]);
  });

  it("should keep a toast that says something went wrong until it is dismissed, and mark it", () => {
    vi.useFakeTimers();
    render(<Subject />);

    act(() => void notify("The file cannot be read", { tone: EToastTone.ERROR }));
    act(() => void vi.advanceTimersByTime(60_000));

    const toast = document.querySelector("[data-slot=toast]");

    expect(shown()).toEqual(["The file cannot be read"]);
    expect(toast?.getAttribute("data-type")).toBe("error");
    expect(toast?.querySelector(":scope > svg")).not.toBeNull();
  });

  it("should take away the toast it is told to", () => {
    render(<Subject />);

    let id = "";

    act(() => {
      id = notify("One");
      notify("Two");
    });
    act(() => dismissToast(id));

    expect(shown()).toEqual(["Two"]);
  });
});
