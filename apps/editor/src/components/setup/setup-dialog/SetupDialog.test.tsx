import type { JSX } from "react";

import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { findLastFocus, holdFocus, returnFocus } from "../../../core/command-menu/field.helper.ts";
import { SETUP_PART } from "../../../core/consts/part.const.ts";
import { SETUP_STORAGE_KEY } from "../../../core/consts/storage.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SetupDialog from "./SetupDialog.tsx";



/**
 * @description
 * The dialog over a page that has a canvas, and a button beside it
 *
 * @returns The rendered page
 */
function Page(): JSX.Element {
  return (
    <TooltipProvider>
      <div data-slot="canvas" tabIndex={-1} />
      <button type="button" tabIndex={0}>Beside</button>
      <SetupDialog />
    </TooltipProvider>
  );
}

describe("the dialog of the setup", () => {
  // What it holds is loaded before it is opened.
  beforeAll(async () => void await SETUP_PART.load());

  it("should show nothing while it is closed", () => {
    render(<Page />);

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("should open with the focus on what answers it, and have no button at its corner", async () => {
    render(<Page />);
    act(() => useDialogStore.getState().openDialog(EDialog.SETUP));

    expect(screen.getByRole("dialog", { name: "Set up SATD", description: "It is filled in already, and you can change all of it later." })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));
  });

  it("should close with Escape, note that it was answered, and give the canvas the focus", async () => {
    render(<Page />);
    sessionStorage.setItem(SETUP_STORAGE_KEY, "true");
    act(() => useDialogStore.getState().openDialog(EDialog.SETUP));
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    expect(useDialogStore.getState().dialog).toBeNull();
    expect(sessionStorage.getItem(SETUP_STORAGE_KEY)).toBeNull();
    await waitFor(() => expect(document.activeElement?.getAttribute("data-slot")).toBe("canvas"));
  });

  it("should give the canvas the focus also where it was opened from the command menu, and leave nothing to the dialog that is opened after it", async () => {
    render(<Page />);

    const button = screen.getByRole("button", { name: "Beside" });

    button.focus();
    holdFocus();
    act(() => useDialogStore.getState().openDialog(EDialog.SETUP));
    returnFocus();
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));
    act(() => useDialogStore.getState().closeDialog());
    await waitFor(() => expect(document.activeElement?.getAttribute("data-slot")).toBe("canvas"));
    (document.activeElement as HTMLElement).blur();

    expect(findLastFocus()).toBe(true);
  });

  it("should have what opens in its place give the canvas the focus in turn", async () => {
    render(<Page />);
    act(() => useDialogStore.getState().openDialog(EDialog.SETUP));
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));
    act(() => useDialogStore.getState().openSettings());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement?.getAttribute("data-slot")).not.toBe("canvas");

    act(() => useDialogStore.getState().closeSettings());
    expect((findLastFocus() as HTMLElement).dataset.slot).toBe("canvas");
  });

  it("should leave the focus to the tour where that comes next", async () => {
    render(<Page />);
    act(() => useDialogStore.getState().openDialog(EDialog.SETUP));
    await waitFor(() => expect(document.activeElement?.textContent).toBe("Next"));
    act(() => {
      useDialogStore.getState().closeDialog();
      useDialogStore.getState().goTour(0);
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    expect(document.activeElement?.getAttribute("data-slot")).not.toBe("canvas");
  });

  it("should stay as something beside it is clicked", () => {
    render(<Page />);
    act(() => useDialogStore.getState().openDialog(EDialog.SETUP));

    const overlay = document.querySelector("[data-slot=dialog-overlay]")!;

    fireEvent.pointerDown(overlay);
    fireEvent.mouseDown(overlay);
    fireEvent.click(overlay);

    expect(useDialogStore.getState().dialog).toBe(EDialog.SETUP);
  });
});
