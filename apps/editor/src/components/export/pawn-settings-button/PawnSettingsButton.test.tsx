import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeAll, describe, expect, it } from "vitest";

import { PAWN_SETTINGS_PART } from "../../../core/consts/part.const.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PawnSettingsButton from "./PawnSettingsButton.tsx";



describe("the button of the options of the code", () => {
  // What it holds is loaded a moment after the editor shows.
  beforeAll(async () => void await PAWN_SETTINGS_PART.load());

  it("should open the options over the canvas, which change the project at once, and close them again", async () => {
    render(<TooltipProvider><PawnSettingsButton /></TooltipProvider>);

    const button = screen.getByRole("button", { name: "Options of the code" });

    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(button);
    fireEvent.click(await screen.findByRole("button", { name: "Decimal" }));

    expect(useExportStore.getState().settings.pawn.colorStyle).toBe("decimal");

    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
