import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { EOutlineReason } from "../../../core/enums/outline-reason.enum.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { EViewOption } from "../../../core/enums/view-option.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useNoticeStore } from "../../../state/notice.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import StageNotice from "./StageNotice.tsx";



/**
 * @description
 * Render the notice of the stage
 */
function mount(): void {
  render(<TooltipProvider><StageNotice /></TooltipProvider>);
}

describe("the notice of the stage", () => {
  it("should say that this is the outline view and why, while nothing is known of the game", () => {
    mount();

    expect(screen.getByRole("note").textContent).toContain("This is the outline view. SATD ships no file of the game");
  });

  it("should have it in few words as well, for a low window", () => {
    mount();

    expect(screen.getByRole("note").textContent).toContain("Outline view. The game view needs your game files.");
  });

  it("should offer the way to hand the game's files over, which opens the settings on them", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Game files" }));

    expect(useDialogStore.getState().settings).toBe(true);
    expect(useDialogStore.getState().section).toBe(ESettingsSection.GAME);
  });

  it("should say nothing behind the setup, and be there after it", () => {
    useDialogStore.getState().openDialog(EDialog.SETUP);
    mount();

    expect(screen.queryByRole("note")).toBeNull();

    act(() => useDialogStore.getState().closeDialog());

    expect(screen.getByRole("note")).toBeDefined();
  });

  it("should go away once files of the game are known", () => {
    mount();
    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(screen.queryByRole("note")).toBeNull();
  });

  it("should say nothing when the user chose the outline view", () => {
    useGameStore.getState().take(TEST_REPORT);
    useViewStore.getState().toggleOption(EViewOption.OUTLINE);
    mount();

    expect(screen.queryByRole("note")).toBeNull();
  });

  it("should say that the browser gives no WebGL2 when that is why, and offer nothing to do about it", () => {
    useGameStore.getState().take(TEST_REPORT);
    useViewStore.getState().setWebgl(false);
    mount();

    expect(screen.getByRole("note").textContent).toContain("This browser gives no WebGL2");
    expect(screen.queryByRole("button", { name: "Game files" })).toBeNull();
  });

  it("should say nothing while the graphics card paints nothing for a moment", () => {
    useGameStore.getState().take(TEST_REPORT);
    useViewStore.getState().setPainting(false);
    mount();

    expect(screen.queryByRole("note")).toBeNull();
  });

  it("should be sent away for good from its button, and say nothing from then on", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));

    expect(screen.queryByRole("note")).toBeNull();
    expect(useNoticeStore.getState().dismissed.has(EOutlineReason.NO_GAME)).toBe(true);
  });

  it("should not come back for a reason it was sent away for, and still say another", () => {
    useNoticeStore.getState().dismiss(EOutlineReason.NO_GAME);
    mount();

    expect(screen.queryByRole("note")).toBeNull();

    act(() => useGameStore.getState().take(TEST_REPORT));
    act(() => useViewStore.getState().setWebgl(false));

    expect(screen.getByRole("note").textContent).toContain("no WebGL2");
  });
});
