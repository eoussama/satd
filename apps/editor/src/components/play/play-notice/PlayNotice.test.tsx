import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import PlayNotice from "./PlayNotice.tsx";



describe("the notice of the preview", () => {
  it("should say that it is in outline without the game's files, and open the settings on them over the preview", () => {
    useDialogStore.getState().openPreview();
    render(<PlayNotice />);

    expect(screen.getByRole("note").textContent).toContain("Shown in outline. With your game files");

    fireEvent.click(screen.getByRole("button", { name: "Game files" }));

    expect(useDialogStore.getState()).toMatchObject({ settings: true, section: ESettingsSection.GAME, preview: true });
  });

  it("should say nothing with them, also when the canvas is in outline by choice", () => {
    useGameStore.getState().take(TEST_REPORT);
    useViewStore.setState(({ options }) => ({ options: { ...options, outline: true } }));
    render(<PlayNotice />);

    expect(screen.queryByRole("note")).toBeNull();
  });

  it("should say what the browser lacks, and offer nothing for it", () => {
    useGameStore.getState().take(TEST_REPORT);
    render(<PlayNotice />);
    act(() => usePlayStore.getState().setPainting(false));

    expect(screen.getByRole("note").textContent).toContain("The graphics card paints nothing now.");

    act(() => useViewStore.getState().setWebgl(false));

    expect(screen.getByRole("note").textContent).toContain("This browser gives no WebGL2");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
