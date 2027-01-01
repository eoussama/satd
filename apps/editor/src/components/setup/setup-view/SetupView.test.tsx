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

/**
 * @description
 * List what the step asks
 *
 * @returns The names of its rows
 */
function listRows(): ReadonlyArray<string | null | undefined> {
  return Array.from(document.querySelectorAll("[data-slot=setup-row]"), row => row.querySelector("span")?.textContent);
}

/**
 * @description
 * Go to the last step, with the steps on top
 */
function goToAssets(): void {
  fireEvent.click(screen.getByRole("button", { name: "Assets" }));
}

describe("what the setup shows", () => {
  beforeEach(() => useDialogStore.getState().openDialog(EDialog.SETUP));

  it("should ask how the editor looks and works first, then what the game's screen is, and for its files last", () => {
    mount();

    expect(screen.getByRole("dialog", { name: "Set up SATD", description: "It is filled in already, and you can change all of it later." })).toBeDefined();
    expect(listRows()).toEqual(["Language", "Theme", "Mouse wheel", "On the canvas"]);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByRole("dialog", { name: "Your game's screen", description: "What you write for, and what you see around your TextDraws." })).toBeDefined();
    expect(listRows()).toEqual(["Server", "Background", "What the game shows", "Client"]);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByRole("dialog", { name: "Your game's assets", description: "SATD draws as the game does once it has them." })).toBeDefined();
    expect(listRows()).toEqual([]);
    expect(screen.getByText("Drop the folder here")).toBeDefined();
  });

  it("should have the way out at the first two steps, the way back at the last two, and what ends it at the last", () => {
    mount();

    const list = (): ReadonlyArray<string> => ["Skip", "Back", "Next", "Later"].filter(name => screen.queryByRole("button", { name }) !== null);

    expect(list()).toEqual(["Skip", "Next"]);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(list()).toEqual(["Skip", "Back", "Next"]);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(list()).toEqual(["Back", "Later"]);
  });

  it("should close with Skip, with every setting as it was when nothing was touched", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Skip" }));

    expect(useDialogStore.getState().dialog).toBeNull();
    expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
  });

  it("should go on and back with the focus on what goes on, and the step told", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(focused()).toBe("Next");
    expect(listSaid()).toEqual(["Your game's screen, step 2 of 3"]);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(focused()).toMatch(/^Choose (?:folder|files)$/);
    expect(listSaid().at(-1)).toBe("Your game's assets, step 3 of 3");

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));

    expect(focused()).toBe("Next");
    expect(listSaid().at(-1)).toBe("Set up SATD, step 1 of 3");
  });

  it("should not take the second click of a double click for one on the button that comes in its place", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Next" }), { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Next" }), { detail: 2 });

    expect(useDialogStore.getState().setupPage).toBe(ESetupPage.GAME);

    fireEvent.click(screen.getByRole("button", { name: "Next" }), { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Later" }), { detail: 2 });

    expect(useDialogStore.getState()).toMatchObject({ dialog: EDialog.SETUP, setupPage: ESetupPage.ASSETS });

    fireEvent.click(screen.getByRole("button", { name: "Back" }), { detail: 1 });
    fireEvent.click(screen.getByRole("button", { name: "Back" }), { detail: 2 });

    expect(useDialogStore.getState().setupPage).toBe(ESetupPage.GAME);

    goToAssets();
    fireEvent.click(screen.getByRole("button", { name: "Later" }), { detail: 1 });

    expect(useDialogStore.getState().dialog).toBeNull();
  });

  it("should not go through its steps while Enter is held", () => {
    mount();

    const button = screen.getByRole("button", { name: "Next" });
    const [press, held] = [false, true].map(repeat => createEvent.keyDown(button, { key: "Enter", repeat }));

    fireEvent(button, press!);
    fireEvent(button, held!);

    expect([press?.defaultPrevented, held?.defaultPrevented]).toEqual([false, true]);
  });

  it("should turn to the game's files as a folder is read that was dropped at another step, and stay on that when it is gone back to", () => {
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
    goToAssets();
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
    goToAssets();
    act(() => useGameStore.getState().begin());
    act(() => screen.getByRole("button", { name: "Back" }).focus());
    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(focused()).toBe("Back");
  });

  it("should show at once that the editor has the game where it has it already", () => {
    useGameStore.getState().take(TEST_REPORT);
    mount();
    goToAssets();

    expect(screen.getByText("SATD draws with your game now")).toBeDefined();
    expect(focused()).toBe("Done");
  });
});
