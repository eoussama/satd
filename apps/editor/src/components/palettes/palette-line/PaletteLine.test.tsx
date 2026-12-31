import type { IPaletteLineProps } from "../../../core/types/props/palette-line.props.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listPalettes } from "../../../core/palette/list.helper.ts";
import { follow, SHOP } from "../../../test/palettes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PaletteLine from "./PaletteLine.tsx";



const onChange = vi.fn<() => void>();
const onLetGo = vi.fn<(name: string) => void>();
const onNamed = vi.fn<(isLeft: boolean) => void>();

/**
 * @description
 * Render the line over the picker of a color
 *
 * @param change - What differs from a color that follows the gold of the shop
 * @returns The line
 */
function line(change: Partial<IPaletteLineProps> = {}): HTMLElement {
  render(<TooltipProvider><PaletteLine color={0xF2C14EFF} named={follow("gold")} palettes={listPalettes({ palettes: [SHOP] }, [])} fresh={null} onNamed={onNamed} onChange={onChange} onLetGo={onLetGo} {...change} /></TooltipProvider>);

  return document.querySelector<HTMLElement>("[data-slot=palette-line]")!;
}

describe("the line that says what a color follows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should say which color of which palette it is, and how opaque where it has an alpha of its own", () => {
    expect(line().textContent).toBe("gold Los Santos");
    expect(line({ named: follow("ink", 224), color: 0x10141FE0 }).ownerDocument.querySelectorAll("[data-slot=palette-line]")[1]?.textContent).toBe("ink 88% Los Santos");
  });

  it("should have it changed or let go of, and say which before it does", () => {
    line();
    fireEvent.click(screen.getByRole("button", { name: "Change gold wherever it is used" }));
    fireEvent.click(screen.getByRole("button", { name: "Let go of gold, and keep the color" }));

    expect(onChange).toHaveBeenCalledOnce();
    expect(onLetGo).toHaveBeenCalledExactlyOnceWith("gold");
  });

  it("should ask for the name of the one that was only just made, with all of it selected, and for no other", () => {
    line({ fresh: { palette: "shop", color: "ink", mergeKey: "add" } });
    expect(screen.queryByRole("textbox")).toBeNull();

    line({ fresh: { palette: "shop", color: "gold", mergeKey: "add" } });

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Name of the color" });

    expect(document.activeElement).toBe(field);
    expect([field.value, field.selectionStart, field.selectionEnd]).toEqual(["gold", 0, 4]);

    fireEvent.keyDown(field, { key: "Escape" });
    expect(onNamed).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("should be there for a color that is free, without a button, and for colors that differ", () => {
    expect(line({ named: null }).textContent).toBe("Not from a palette");
    expect(screen.queryByRole("button")).toBeNull();
    expect(line({ named: null, color: null }).ownerDocument.querySelectorAll("[data-slot=palette-line]")[1]?.textContent).toBe("Mixed");
  });

  it("should say that a color is free that follows one that is gone", () => {
    expect(line({ named: follow("mint") }).textContent).toBe("Not from a palette");
  });
});
