import type { IColorDotsProps } from "../../../core/types/props/color-dots.props.type.ts";
import type { IWordColors } from "../../../core/types/words.type.ts";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EWordColor } from "../../../core/enums/word-color.enum.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ColorDots from "./ColorDots.tsx";



/**
 * @description
 * What the row shows of words that have the color of their text
 */
const COLORS: IWordColors = { own: 0xF2C14EFF, on: EWordColor.OWN, shade: null, hasLighter: false, hasOwn: true, note: null, isBlocked: false };

/**
 * @description
 * Render the row
 *
 * @param change - What differs from words that have the color of their text
 * @param props - What else the row is given
 * @returns What it calls
 */
function show(change: Partial<IWordColors> = {}, props: Partial<IColorDotsProps> = {}): Pick<IColorDotsProps, "onLeave" | "onPick" | "onTravel"> {
  const calls = { onPick: vi.fn(), onLeave: vi.fn(), onTravel: vi.fn() };

  render(<TooltipProvider><ColorDots colors={{ ...COLORS, ...change }} {...calls} {...props} /></TooltipProvider>);

  return calls;
}

/**
 * @description
 * List what the dots are called
 *
 * @returns The names, in their order
 */
function names(): Array<string | null> {
  return screen.getAllByRole("button").map(button => button.getAttribute("aria-label"));
}

describe("the row of dots", () => {
  it("should be a toolbar with the color of the text and the seven of the game, each a switch with a name", () => {
    show();

    expect(screen.getByRole("toolbar", { name: "Color of the selected words" })).toBeDefined();
    expect(names()).toEqual(["The text's own color", "Red", "Green", "Blue", "Yellow", "Purple", "White", "Black"]);
    expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(1);
  });

  it("should say of the one that is on that it gets lighter, and show its shade", () => {
    show({ on: EWordColor.RED, shade: { color: EWordColor.RED, lighter: 1 }, hasLighter: true });

    const red = screen.getByRole("button", { name: "Red, lighter with each click", pressed: true });

    expect(red.querySelector("circle")?.getAttribute("fill")).toBe("rgb(255 37 43 / 1)");
    expect(screen.getByRole("button", { name: "Green" }).querySelector("circle")?.getAttribute("fill")).toBe("rgb(54 104 44 / 1)");
  });

  it("should not say that it gets lighter where the game has nothing lighter for the words", () => {
    show({ on: EWordColor.RED, shade: { color: EWordColor.RED, lighter: 0 } });

    expect(screen.getByRole("button", { name: "Red", pressed: true })).toBeDefined();
  });

  it("should tell which dot is pressed, and take the focus from nothing for it", () => {
    const { onPick } = show();
    const yellow = screen.getByRole("button", { name: "Yellow" });

    expect(fireEvent.mouseDown(yellow)).toBe(false);
    fireEvent.click(yellow);
    expect(onPick).toHaveBeenCalledExactlyOnceWith(EWordColor.YELLOW);
  });

  it("should let the color of the text rest where the game has no way back to it, and say so", () => {
    const { onPick } = show({ on: EWordColor.RED, hasOwn: false });
    const own = screen.getByRole("button", { name: "The text's own color, which the game has no way back to here" });

    expect(own.getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(own);
    expect(onPick).not.toHaveBeenCalled();
  });

  it("should let all of them rest while no color can be given", () => {
    const { onPick } = show({ on: null, isBlocked: true });

    screen.getAllByRole("button").forEach(button => fireEvent.click(button));
    expect(onPick).not.toHaveBeenCalled();
    expect(names()[0]).toBe("The text's own color");
  });

  it("should be one stop of the Tab key, at the dot that is on, or none where it is told so", () => {
    show({ on: EWordColor.BLUE, shade: { color: EWordColor.BLUE, lighter: 0 } });
    expect(screen.getAllByRole("button").filter(button => button.tabIndex === 0).map(button => button.dataset.dot)).toEqual([EWordColor.BLUE]);
  });

  it("should be no stop of the Tab key where it is told so", () => {
    show({}, { isStop: false });
    expect(screen.getAllByRole("button").map(button => button.getAttribute("tabindex"))).toEqual(Array.from({ length: 8 }).fill("-1"));
  });

  it("should be gone along with the arrow keys, around its ends, and with Home and End", () => {
    show();

    const dots = screen.getAllByRole("button");
    const press = (key: string): number => {
      fireEvent.keyDown(document.activeElement!, { key });

      return dots.indexOf(document.activeElement as HTMLElement);
    };

    dots[0]!.focus();
    expect(["ArrowRight", "ArrowRight", "ArrowLeft", "End", "ArrowRight", "ArrowLeft", "Home"].map(press)).toEqual([1, 2, 1, 7, 0, 7, 0]);
  });

  it("should go the other way where the page reads from right to left", () => {
    render(<div dir="rtl" style={{ direction: "rtl" }}><TooltipProvider><ColorDots colors={COLORS} onPick={vi.fn()} onLeave={vi.fn()} onTravel={vi.fn()} /></TooltipProvider></div>);

    const dots = screen.getAllByRole("button");

    dots[0]!.focus();
    fireEvent.keyDown(dots[0]!, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(dots[1]);
  });

  it("should go back to the text with Escape, and hand an undo and a redo to it", () => {
    const { onLeave, onTravel } = show();
    const [dot] = screen.getAllByRole("button");

    expect(fireEvent.keyDown(dot!, { key: "Escape" })).toBe(false);
    expect(onLeave).toHaveBeenCalledOnce();

    expect(fireEvent.keyDown(dot!, { key: "z", ctrlKey: true })).toBe(false);
    fireEvent.keyDown(dot!, { key: "z", ctrlKey: true, shiftKey: true });
    expect(vi.mocked(onTravel).mock.calls).toEqual([[false], [true]]);
  });

  it("should keep a letter and Backspace from the editor, and let a shortcut and the Tab key go on", () => {
    show();

    const heard = vi.fn();
    const [dot] = screen.getAllByRole("button");

    window.addEventListener("keydown", heard);
    fireEvent.keyDown(dot!, { key: "t" });
    fireEvent.keyDown(dot!, { key: "Backspace" });
    fireEvent.keyDown(dot!, { key: "Enter" });
    expect(heard).not.toHaveBeenCalled();

    fireEvent.keyDown(dot!, { key: "k", ctrlKey: true });
    fireEvent.keyDown(dot!, { key: "Tab" });
    expect(heard).toHaveBeenCalledTimes(2);
    window.removeEventListener("keydown", heard);
  });
});
