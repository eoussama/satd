import type { ReactNode } from "react";

import { act, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { DEFAULT_SETTINGS } from "../../../core/consts/settings.const.ts";
import { findFirstFocus } from "../../../core/dialog/focus.helper.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { ESetupPage } from "../../../core/enums/setup-page.enum.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { Dialog, DialogContent } from "../../ui/dialog.tsx";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import SetupView from "./SetupView.tsx";



/**
 * @description
 * Render the setup in a dialog
 */
function mount(): void {
  const frame = (children: ReactNode): ReactNode => <TooltipProvider><Dialog open><DialogContent showCloseButton={false} initialFocus={findFirstFocus}>{children}</DialogContent></Dialog></TooltipProvider>;

  render(frame(<SetupView />));
}

/**
 * @description
 * Read what the button with the focus says
 *
 * @returns Its words
 */
function focused(): string | undefined {
  return document.activeElement?.textContent;
}

/**
 * @description
 * List what a screen reader was told
 *
 * @returns The words, the last at the end
 */
function listSaid(): ReadonlyArray<string> {
  return useAnnounceStore.getState().said.map(({ message }) => message);
}

describe("what the setup shows", () => {
  beforeEach(() => useDialogStore.getState().openDialog(EDialog.SETUP));

  it("should begin with the server, the theme, the background and what the game shows", () => {
    mount();

    expect(screen.getByRole("dialog", { name: "Set up SATD" }).querySelectorAll("[data-slot=setup-row]")).toHaveLength(4);
    expect(screen.getByText("1 of 2")).toBeDefined();
    expect(screen.getByText("Step 1 of 2")).toBeDefined();
    expect(screen.queryByText("Drop the folder here")).toBeNull();
  });

  it("should close with Skip, with every setting as it was when nothing was touched", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));

    expect(useDialogStore.getState().dialog).toBeNull();
    expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
  });

  it("should go on to the game's files and back, with the focus on what goes on and the page told", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByRole("dialog", { name: "Your game's files" })).toBeDefined();
    expect(focused()).toMatch(/^(?:Pick|Choose) (?:folder|files)$/);
    expect(document.querySelector("[data-slot=setup-row]")?.closest("[inert]")).not.toBeNull();
    expect(listSaid()).toEqual(["Your game's files, step 2 of 2"]);

    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByRole("dialog", { name: "Set up SATD" })).toBeDefined();
    expect(document.querySelector("[data-slot=setup-row]")?.closest("[inert]")).toBeNull();
    expect(focused()).toBe("Next");
    expect(listSaid().at(-1)).toBe("Set up SATD, step 1 of 2");
  });

  it("should not take the second click of a double click on Next for one on the button that comes in its place", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Next" }), { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Later" }), { detail: 2 });

    expect(useDialogStore.getState()).toMatchObject({ dialog: EDialog.SETUP, setupPage: ESetupPage.GAME });

    fireEvent.click(screen.getByRole("button", { name: "Later" }), { detail: 1 });

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should not go through its pages while Enter is held", () => {
    mount();

    const button = screen.getByRole("button", { name: "Next" });
    const [press, held] = [false, true].map(repeat => createEvent.keyDown(button, { key: "Enter", repeat }));

    fireEvent(button, press!);
    fireEvent(button, held!);

    expect([press?.defaultPrevented, held?.defaultPrevented]).toEqual([false, true]);
  });

  it("should turn to the game's files as a folder is read that was dropped on the first page, and stay on that when it is gone back to", () => {
    mount();
    act(() => useGameStore.getState().begin());

    expect(screen.getByRole("progressbar")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    act(() => useGameStore.getState().advance({ done: 1, total: 5, path: "data/fonts.dat" }));

    expect(screen.queryByRole("progressbar")).toBeNull();
    expect(screen.getByRole("button", { name: "Next" })).toBeDefined();
  });

  it("should have the focus on what ends it while files are read and after, and on what asks for a folder again where they gave nothing", async () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    act(() => useGameStore.getState().begin());
    await waitFor(() => expect(focused()).toBe("Later"));

    act(() => useGameStore.getState().fail("Nothing was found."));
    await waitFor(() => expect(focused()).toMatch(/folder|files/));

    act(() => useGameStore.getState().begin());
    act(() => useGameStore.getState().take(TEST_REPORT));
    await waitFor(() => expect(focused()).toBe("Done"));

    expect(listSaid().at(-1)).toBe("SATD draws with your game now");

    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    // It was asked for, and is not followed by the tour.
    expect(useDialogStore.getState()).toMatchObject({ dialog: null, tour: null });
  });

  it("should leave the focus where it is while files are read, once it was taken somewhere else", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    act(() => useGameStore.getState().begin());
    act(() => screen.getByRole("button", { name: "Back" }).focus());
    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(focused()).toBe("Back");
  });

  it("should show at once that the editor has the game where it has it already", () => {
    useGameStore.getState().take(TEST_REPORT);
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByText("SATD draws with your game now")).toBeDefined();
    expect(focused()).toBe("Done");
  });
});
