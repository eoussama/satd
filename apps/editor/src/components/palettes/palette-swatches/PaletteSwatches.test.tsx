import type { IPalette, IPaletteColor } from "@satd/model";

import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makePalette, SHOP } from "../../../test/palettes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PaletteSwatches from "./PaletteSwatches.tsx";



const onPick = vi.fn<(palette: IPalette, color: IPaletteColor) => void>();
const onAdd = vi.fn<(palette: IPalette) => void>();
const MANY = makePalette("many", Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`c${index}`, index * 256 + 255])));

/**
 * @description
 * Render the colors of a palette
 *
 * @param palette - The palette
 * @param followed - The id of the color that is followed, none unless given
 * @param canAdd - Whether a color can be put into it, which it cannot unless given
 * @returns The colors
 */
function swatches(palette = SHOP, followed: string | null = null, canAdd = false): ReadonlyArray<HTMLElement> {
  render(<TooltipProvider><PaletteSwatches palette={palette} followed={followed} canAdd={canAdd} onPick={onPick} onAdd={onAdd} /></TooltipProvider>);

  return screen.queryAllByRole("button");
}

describe("the colors of a palette in a picker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should stand under its name, each called by its own and by its value", () => {
    expect(swatches().map(button => button.getAttribute("aria-label"))).toEqual(["gold, 0xF2C14EFF", "ink, 0x10141FFF"]);
    expect(screen.getByRole("toolbar", { name: "Los Santos" })).toBeDefined();
  });

  it("should mark the one that is followed", () => {
    expect(swatches(SHOP, "ink").map(button => button.getAttribute("aria-pressed"))).toEqual(["false", "true"]);
  });

  it("should tell which one was clicked", () => {
    fireEvent.click(swatches()[1]!);

    expect(onPick).toHaveBeenCalledExactlyOnceWith(SHOP, SHOP.colors[1]);
  });

  it("should have a way into it where there is one, and tell which palette that is", () => {
    fireEvent.click(swatches(SHOP, null, true)[0]!);

    expect(onAdd).toHaveBeenCalledExactlyOnceWith(SHOP);
  });

  it("should be one stop of the Tab key, at the one that is followed, and be gone through with the arrow keys, nine to a row", () => {
    const buttons = swatches(MANY, "c1");
    const stops = (): ReadonlyArray<number> => buttons.flatMap(({ tabIndex }, index) => tabIndex === 0 ? [index] : []);
    const press = (key: string): number => {
      fireEvent.keyDown(document.activeElement!, { key });

      return buttons.indexOf(document.activeElement as HTMLElement);
    };

    expect(stops()).toEqual([1]);
    act(() => buttons[1]!.focus());

    expect(["ArrowRight", "ArrowDown", "ArrowDown", "ArrowUp", "ArrowUp", "ArrowLeft", "End", "ArrowRight", "Home", "ArrowLeft"].map(press)).toEqual([2, 11, 11, 2, 2, 1, 11, 11, 0, 0]);
    expect(stops()).toEqual([0]);
  });

  it("should say the name of one that has no color yet, and nothing else", () => {
    expect(swatches(makePalette("empty", {}, "Bank"))).toEqual([]);
    expect(screen.getByText("Bank")).toBeDefined();
    expect(screen.queryByRole("toolbar")).toBeNull();
  });
});
