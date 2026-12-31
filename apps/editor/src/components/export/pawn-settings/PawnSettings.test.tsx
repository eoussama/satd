import { createDocument, createTextDraw } from "@satd/model";
import { EPawnTarget, EVariableShape } from "@satd/pawn";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DEFAULT_PAWN_SETTINGS } from "../../../core/consts/export.const.ts";
import { EPaletteColors } from "../../../core/enums/palette-colors.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useExportStore } from "../../../state/export.state.ts";
import { GILDED, SHOP } from "../../../test/palettes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PawnSettings from "./PawnSettings.tsx";



describe("the options of the project", () => {
  it("should change how the project is written, and offer to put that back only then", () => {
    render(<TooltipProvider><PawnSettings /></TooltipProvider>);

    expect(screen.queryByRole("button", { name: "Reset the options" })).toBeNull();

    fireEvent.click(screen.getByRole("switch", { name: "Functions" }));

    expect(useExportStore.getState().settings.pawn.functions).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Reset the options" }));

    expect(useExportStore.getState().settings.pawn).toEqual(DEFAULT_PAWN_SETTINGS);
    expect(screen.queryByRole("button", { name: "Reset the options" })).toBeNull();
  });

  it("should leave the server as it is, which is picked elsewhere and is none of the options that are put back", () => {
    useExportStore.getState().setPawn({ target: EPawnTarget.SAMP });
    render(<TooltipProvider><PawnSettings /></TooltipProvider>);

    expect(screen.queryByRole("button", { name: "Reset the options" })).toBeNull();

    fireEvent.click(screen.getByRole("switch", { name: "Functions" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset the options" }));

    expect(useExportStore.getState().settings.pawn).toEqual({ ...DEFAULT_PAWN_SETTINGS, target: EPawnTarget.SAMP });
  });

  it("should have what is about imported code once a TextDraw of the document was imported", () => {
    useExportStore.getState().remember({ a: { setters: [], arguments: {} } });
    render(<TooltipProvider><PawnSettings /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "More" }));

    expect(screen.queryByRole("switch", { name: "Computed values" })).toBeNull();

    act(() => useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] })));

    expect(screen.getByRole("switch", { name: "Computed values" })).toBeDefined();
  });

  it("should have how the colors of palettes are written once a TextDraw follows one, and put that back with the others", () => {
    render(<TooltipProvider><PawnSettings /></TooltipProvider>);

    expect(screen.queryByRole("group", { name: "Palette colors" })).toBeNull();

    act(() => useDocumentStore.getState().open(createDocument({ name: "Shop", palettes: [SHOP], textdraws: [createTextDraw({ id: "a", name: "a", ...GILDED })] })));
    fireEvent.click(screen.getByRole("button", { name: "Names" }));

    expect(useExportStore.getState().settings.pawn.paletteColors).toBe(EPaletteColors.NAMES);

    fireEvent.click(screen.getByRole("button", { name: "Reset the options" }));

    expect(useExportStore.getState().settings.pawn).toEqual(DEFAULT_PAWN_SETTINGS);
  });

  it("should leave the names of a script too, which an import chose, and count them as nothing that was changed", () => {
    const home = { handle: "td", player: null, setter: null, players: [], declaration: null, turn: 0, isCopy: false, array: null };

    useDocumentStore.getState().open(createDocument({ name: "Bank", textdraws: [createTextDraw({ id: "a", name: "a" })] }));
    useExportStore.getState().remember({ a: { setters: [], arguments: {}, home } });
    useExportStore.getState().setPawn({ variables: EVariableShape.SCRIPT });
    render(<TooltipProvider><PawnSettings /></TooltipProvider>);

    expect(screen.getByRole("button", { name: "As in the script" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByRole("button", { name: "Reset the options" })).toBeNull();

    fireEvent.click(screen.getByRole("switch", { name: "Functions" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset the options" }));

    expect(useExportStore.getState().settings.pawn).toEqual({ ...DEFAULT_PAWN_SETTINGS, variables: EVariableShape.SCRIPT });

    fireEvent.click(screen.getByRole("button", { name: "Arrays" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset the options" }));

    expect(useExportStore.getState().settings.pawn).toEqual(DEFAULT_PAWN_SETTINGS);
  });
});
