import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { EViewOption } from "../../../core/enums/view-option.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ViewStatus from "./ViewStatus.tsx";



/**
 * @description
 * Render the view of the status bar
 *
 * @returns The button that says which view shows
 */
function mount(): HTMLElement {
  render(<TooltipProvider><ViewStatus /></TooltipProvider>);

  return screen.getByRole("button");
}

describe("the view in the status bar", () => {
  it("should say that the outline view shows for want of the game's files, to start with", () => {
    expect(mount().textContent).toBe("Outline · no game files");
  });

  it("should say that the game's files are missing in the color of a warning, and nothing else in it", () => {
    const button = mount();

    expect(button.classList.contains("text-warning")).toBe(true);

    act(() => useGameStore.getState().begin());

    expect(button.classList.contains("text-warning")).toBe(false);

    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(button.classList.contains("text-warning")).toBe(false);

    act(() => useViewStore.getState().toggleOption(EViewOption.OUTLINE));

    expect(button.classList.contains("text-warning")).toBe(false);
  });

  it("should say that the game view shows, and with which fonts, once files of the game are known", () => {
    const button = mount();

    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(button.textContent).toBe("Game · modified fonts");
  });

  it("should follow the view as the user switches it, and as the browser turns out to have no WebGL2", () => {
    const button = mount();

    act(() => useGameStore.getState().take(TEST_REPORT));
    act(() => useViewStore.getState().toggleOption(EViewOption.OUTLINE));

    expect(button.textContent).toBe("Outline");

    act(() => useViewStore.getState().toggleOption(EViewOption.OUTLINE));
    act(() => useViewStore.getState().setWebgl(false));

    expect(button.textContent).toBe("Outline · no WebGL2");
  });

  it("should say that a folder is being read for as long as it is, and the view again after", () => {
    const button = mount();

    act(() => useGameStore.getState().begin());

    expect(button.textContent).toBe("Reading the game's files");

    act(() => useGameStore.getState().fail("Nothing was found."));

    expect(button.textContent).toBe("Outline · no game files");
  });

  it("should open the settings on the game's files", () => {
    fireEvent.click(mount());

    expect(useDialogStore.getState().settings).toBe(true);
    expect(useDialogStore.getState().section).toBe(ESettingsSection.GAME);
  });
});
