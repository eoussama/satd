import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { PICTURE_EXPORT_PART } from "../../../core/consts/part.const.ts";
import { EDialog } from "../../../core/enums/dialog.enum.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PictureDialog from "./PictureDialog.tsx";



vi.mock("../../../core/shot/shot.helper.ts", async original => ({
  ...await original<typeof import("../../../core/shot/shot.helper.ts")>(),
  takeShot: async () => new Promise(() => {}),
}));

describe("the dialog of the export as a picture", () => {
  // What it holds is loaded a moment after the editor shows.
  beforeAll(async () => void await PICTURE_EXPORT_PART.load());

  it("should point at the game files while the editor knows none, and paint once it does", () => {
    render(<TooltipProvider><PictureDialog /></TooltipProvider>);

    expect(screen.queryByRole("dialog")).toBeNull();

    act(() => useDialogStore.getState().openDialog(EDialog.EXPORT_PICTURE));

    const dialog = screen.getByRole("dialog", { name: "Export as a picture" });

    expect(within(dialog).getByRole("button", { name: "Game files" })).toBeDefined();

    act(() => useGameStore.getState().take(TEST_REPORT));

    expect(within(dialog).queryByRole("button", { name: "Game files" })).toBeNull();
    expect(within(dialog).getByRole("status").textContent).toBe("Painting");

    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));

    expect(useDialogStore.getState().dialog).toBeNull();
  });
});
