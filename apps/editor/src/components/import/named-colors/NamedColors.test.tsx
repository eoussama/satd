import type { IFoundColor } from "../../../core/types/reading.type.ts";

import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useImportStore } from "../../../state/import.state.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import NamedColors from "./NamedColors.tsx";



/**
 * @description
 * Show the colors of some code
 *
 * @param colors - The colors
 * @returns The list they are in
 */
function show(...colors: ReadonlyArray<IFoundColor>): HTMLElement {
  render(<TooltipProvider><NamedColors colors={colors} /></TooltipProvider>);

  return screen.getByRole("list", { name: "Colors the code has a name for" });
}

const GOLD: IFoundColor = { define: "TD_COLOR_GOLD", name: "gold", color: 0xF2C14EFF };
const PANEL: IFoundColor = { define: "PANEL", name: "PANEL", color: 0x10141FE0 };

describe("the colors some code has a name for", () => {
  it("should each show with what they are called in a palette and their value, and how many there are", () => {
    const list = show(GOLD, PANEL);

    expect(within(list).getAllByRole("listitem").map(({ textContent, title }) => [textContent, title])).toEqual([["gold0xF2C14EFF", "TD_COLOR_GOLD"], ["PANEL0x10141FE0", "PANEL"]]);
    expect(list.querySelectorAll("[data-slot=color-dot]")).toHaveLength(2);
    expect(screen.getByRole("heading").textContent).toBe("Named colors2");
    // What does not scroll takes no press of Tab.
    expect(list.getAttribute("tabindex")).toBeNull();
  });

  it("should come in as a palette unless that is switched off, on its words as well", () => {
    show(GOLD);

    const toggle = screen.getByRole("switch", { name: "As a palette", description: "Keep the names the script has for its colors. Off, their values are taken." });

    expect(toggle.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(toggle);
    expect(useImportStore.getState().asPalette).toBe(false);
    fireEvent.click(screen.getByText("As a palette"));
    expect(useImportStore.getState().asPalette).toBe(true);
  });

  it("should be scrolled to with the keys where there are more than show", () => {
    expect(show(...Array.from({ length: 9 }, (_, index) => ({ ...GOLD, define: `C${index}` }))).tabIndex).toBe(0);
  });
});
