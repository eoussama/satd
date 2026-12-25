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
    expect(mount().textContent).toBe("Outline view, no game files");
  });

  it("should say that the game view shows, and with which fonts, once files of the game are known", () => {
    const button = mount();

    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(button.textContent).toBe("Game view, modified fonts");
  });

  it("should follow the view as the user switches it, and as the browser turns out to have no WebGL2", () => {
    const button = mount();

    act(() => useGameStore.getState().take(TEST_REPORT));
    act(() => useViewStore.getState().toggleOption(EViewOption.OUTLINE));

    expect(button.textContent).toBe("Outline view");

    act(() => useViewStore.getState().toggleOption(EViewOption.OUTLINE));
    act(() => useViewStore.getState().setWebgl(false));

    expect(button.textContent).toBe("Outline view, no WebGL2");
  });

  it("should open the settings on the game's files", () => {
    fireEvent.click(mount());

    expect(useDialogStore.getState().settings).toBe(true);
    expect(useDialogStore.getState().section).toBe(ESettingsSection.GAME);
  });
});
