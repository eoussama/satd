import type { TColor } from "@satd/model";

import type { IColorFollowing } from "../../../core/types/palette.type.ts";

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { follow as followShop, GILDED, keepPalettes, makePalette, openPainted } from "../../../test/palettes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ColorPicker from "./ColorPicker.tsx";



const onStart = vi.fn<() => void>();
const onChange = vi.fn<(color: TColor) => void>();
const onEnd = vi.fn<(keep: boolean) => void>();
const onPick = vi.fn<(color: TColor) => void>();

/**
 * @description
 * Render the picker on a color, with every track 200 pixels wide and 100 tall from the corner of the window
 *
 * @param color - The color the picker shows
 */
function picker(color: TColor): void {
  render(<ColorPicker color={color} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);

  for (const track of screen.getAllByRole("slider")) {
    track.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
  }
}

/**
 * @description
 * Find a track of the picker
 *
 * @param name - What the track is called
 * @returns The track
 */
function track(name: string): HTMLElement {
  return screen.getByRole("slider", { name });
}

describe("the color picker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("showing", () => {
    it("should say how saturated and how bright the color is, its hue and its alpha", () => {
      picker(0x0000FF80);

      expect(track("Saturation and brightness").getAttribute("aria-valuetext")).toBe("Saturation 100%, brightness 100%");
      expect(track("Hue").getAttribute("aria-valuenow")).toBe("240");
      expect(track("Alpha").getAttribute("aria-valuenow")).toBe("128");
    });

    it("should count the alpha as the game does, from 0 to 255", () => {
      picker(0xE1E1E1FF);

      expect(track("Alpha").getAttribute("aria-valuemax")).toBe("255");
      expect(track("Alpha").getAttribute("aria-valuenow")).toBe("255");
    });

    it("should not ask how opaque a color is that is solid whatever is picked", () => {
      render(<ColorPicker color={0xE1E1E1FF} isSolid onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);

      expect(screen.getAllByRole("slider").map(slider => slider.getAttribute("aria-label"))).toEqual(["Saturation and brightness", "Hue"]);
    });

    it("should offer the game's own colors, each under what it is and as Pawn writes it", () => {
      picker(0xE1E1E1FF);

      const swatches = screen.getAllByRole("button").map(button => button.getAttribute("aria-label"));

      expect(swatches).toHaveLength(9);
      expect(swatches[0]).toBe("Text color of a new TextDraw, 0xE1E1E1FF");
      expect(swatches[1]).toBe("Box color of a new TextDraw, 0x80808080");
      expect(swatches[2]).toBe("Background color of a new TextDraw, 0x000000FF");
      expect(swatches[4]).toBe("Red of ~r~, 0xB4191DFF");
    });

    it("should say which of the game's colors is the one shown", () => {
      picker(0x80808080);

      expect(screen.getByRole("button", { name: /Box color/ }).getAttribute("aria-pressed")).toBe("true");
      expect(screen.getByRole("button", { name: /Text color/ }).getAttribute("aria-pressed")).toBe("false");
    });
  });

  describe("dragging", () => {
    it("should set how saturated and how bright the color is from where the area is pressed, as one gesture", () => {
      picker(0xFF0000FF);

      const area = track("Saturation and brightness");

      fireEvent.pointerDown(area, { button: 0, pointerId: 1, clientX: 200, clientY: 50 });
      fireEvent.pointerMove(area, { pointerId: 1, clientX: 100, clientY: 0 });
      fireEvent.pointerUp(area, { pointerId: 1 });

      expect(onStart).toHaveBeenCalledOnce();
      expect(onChange.mock.calls).toEqual([[0x800000FF], [0xFF8080FF]]);
      expect(onEnd).toHaveBeenCalledExactlyOnceWith(true);
      expect(onPick).not.toHaveBeenCalled();
    });

    it("should set the hue from where its slider is pressed, and keep the rest of the color", () => {
      picker(0xFF000080);
      fireEvent.pointerDown(track("Hue"), { button: 0, pointerId: 1, clientX: 200 / 3, clientY: 5 });

      expect(onChange).toHaveBeenCalledExactlyOnceWith(0x00FF0080);
    });

    it("should set the alpha from where its slider is pressed, and keep the rest of the color", () => {
      picker(0xE1E1E1FF);

      const alpha = track("Alpha");

      fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, clientX: 100, clientY: 5 });
      fireEvent.pointerMove(alpha, { pointerId: 1, clientX: 0, clientY: 5 });

      expect(onChange.mock.calls).toEqual([[0xE1E1E180], [0xE1E1E100]]);
    });

    it("should give a drag up when the pointer is taken away", () => {
      picker(0xE1E1E1FF);
      fireEvent.pointerDown(track("Alpha"), { button: 0, pointerId: 1, clientX: 100, clientY: 5 });
      fireEvent.pointerCancel(track("Alpha"), { pointerId: 1 });

      expect(onEnd).toHaveBeenCalledExactlyOnceWith(false);
    });

    it("should keep the hue that was chosen through a gray, which has none", () => {
      const { rerender } = render(<ColorPicker color={0xFF0000FF} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);
      const hue = track("Hue");

      hue.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
      fireEvent.pointerDown(hue, { button: 0, pointerId: 1, clientX: 100, clientY: 5 });
      rerender(<ColorPicker color={0x808080FF} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);

      expect(hue.getAttribute("aria-valuenow")).toBe("180");
    });

    it("should leave the handle of the hue at the end it is dragged to, though both ends are the same red", () => {
      const { rerender } = render(<ColorPicker color={0x00FF00FF} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);
      const hue = track("Hue");

      hue.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
      fireEvent.pointerDown(hue, { button: 0, pointerId: 1, clientX: 200, clientY: 5 });

      expect(onChange).toHaveBeenCalledExactlyOnceWith(0xFF0000FF);

      rerender(<ColorPicker color={0xFF0000FF} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);

      expect(hue.getAttribute("aria-valuenow")).toBe("360");
    });

    it("should leave a handle where it was put, though the color it makes holds less than the track tells", () => {
      const { rerender } = render(<ColorPicker color={0x101010FF} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);
      const area = track("Saturation and brightness");

      area.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
      fireEvent.pointerDown(area, { button: 0, pointerId: 1, clientX: 101, clientY: 97 });

      const [made] = onChange.mock.calls[0] ?? [];

      rerender(<ColorPicker color={made ?? 0} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);

      expect((area.firstElementChild as HTMLElement).style.left).toBe("50.5%");
      expect((area.firstElementChild as HTMLElement).style.top).toBe("97%");
    });

    it("should read the handles from the color again once the color is set elsewhere", () => {
      const { rerender } = render(<ColorPicker color={0x00FF00FF} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);
      const hue = track("Hue");

      hue.getBoundingClientRect = () => new DOMRect(0, 0, 200, 100);
      fireEvent.pointerDown(hue, { button: 0, pointerId: 1, clientX: 200, clientY: 5 });
      rerender(<ColorPicker color={0x0000FFFF} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} />);

      expect(hue.getAttribute("aria-valuenow")).toBe("240");
    });
  });

  describe("the keyboard", () => {
    it("should move the hue by a step with the arrow keys, and ten with Shift, each as a color picked in one go", () => {
      picker(0xFF0000FF);

      expect(fireEvent.keyDown(track("Hue"), { key: "ArrowRight", shiftKey: true })).toBe(false);
      expect(onPick).toHaveBeenCalledExactlyOnceWith(0xFF9900FF);
      expect(onStart).not.toHaveBeenCalled();
    });

    it("should move the alpha down and up with the arrow keys", () => {
      picker(0xE1E1E1FF);
      fireEvent.keyDown(track("Alpha"), { key: "ArrowLeft" });
      fireEvent.keyDown(track("Alpha"), { key: "ArrowDown", shiftKey: true });

      expect(onPick.mock.calls).toEqual([[0xE1E1E1FE], [0xE1E1E1F5]]);
    });

    it("should stop a track at its ends", () => {
      picker(0xE1E1E1FF);
      fireEvent.keyDown(track("Alpha"), { key: "ArrowRight" });

      expect(onPick).toHaveBeenCalledExactlyOnceWith(0xE1E1E1FF);
    });

    it("should go to the ends of a track with Home and End, and further at once with the page keys", () => {
      picker(0xFF000080);

      fireEvent.keyDown(track("Alpha"), { key: "End" });
      fireEvent.keyDown(track("Alpha"), { key: "Home" });
      fireEvent.keyDown(track("Alpha"), { key: "PageUp" });
      fireEvent.keyDown(track("Saturation and brightness"), { key: "Home" });

      expect(onPick.mock.calls).toEqual([[0xFF0000FF], [0xFF000000], [0xFF00008A], [0xFFFFFF80]]);
      expect(track("Alpha").getAttribute("aria-valuetext")).toBe("50%");
    });

    it("should move through the area with the four arrow keys: across for the saturation, up and down for the brightness", () => {
      picker(0x804040FF);
      fireEvent.keyDown(track("Saturation and brightness"), { key: "ArrowUp", shiftKey: true });
      fireEvent.keyDown(track("Saturation and brightness"), { key: "ArrowLeft", shiftKey: true });

      expect(onPick.mock.calls).toEqual([[0x9A4D4DFF], [0x804D4DFF]]);
    });

    it("should leave the other keys alone", () => {
      picker(0xFF0000FF);

      expect(fireEvent.keyDown(track("Hue"), { key: "Tab" })).toBe(true);
      expect(onPick).not.toHaveBeenCalled();
    });
  });

  describe("the game's colors", () => {
    it("should pick the one that is clicked, alpha included, in one go", () => {
      picker(0xE1E1E1FF);
      fireEvent.click(screen.getByRole("button", { name: /Box color/ }));

      expect(onPick).toHaveBeenCalledExactlyOnceWith(0x80808080);
      expect(onStart).not.toHaveBeenCalled();
    });
  });

  it("should have a pipette where a color can be taken from the canvas alone, which says what it is for", () => {
    const [onTake, toGoal] = [vi.fn(), vi.fn()];

    picker(0xFF0000FF);
    expect(screen.queryByRole("button", { name: "Take a color from the canvas" })).toBeNull();
    cleanup();

    render(<TooltipProvider><ColorPicker color={0xFF0000FF} toGoal={toGoal} onTake={onTake} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} /></TooltipProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Take a color from the canvas" }));
    expect(onTake).toHaveBeenCalledExactlyOnceWith(toGoal);
  });

  describe("of a color that can follow one of a palette", () => {
    const follow = vi.fn<IColorFollowing["follow"]>();

    /**
     * @description
     * Render the picker of such a color
     *
     * @param named - What it follows
     * @param color - The color
     */
    const nameable = (named: IColorFollowing["named"], color: TColor = 0xF2C14EFF): void => {
      render(<TooltipProvider><ColorPicker color={color} following={{ named, follow, followNew: vi.fn() }} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} /></TooltipProvider>);
    };
    const list = (): ReadonlyArray<string | null> => screen.getAllByRole("button").map(button => button.getAttribute("aria-label"));

    it("should show nothing of palettes while there are none", () => {
      nameable(null);

      // But for the one quiet line that makes the first.
      expect(list()).toHaveLength(10);
      expect(screen.getByRole("button", { name: "Add to a palette" })).toBeDefined();
      expect(document.querySelector("[data-slot=palette-line], [data-slot=palettes]")).toBeNull();
      expect(screen.queryByText("Game")).toBeNull();
    });

    it("should have what it follows over it, and the palettes before the colors of the game, those of the project first", () => {
      keepPalettes(makePalette("bank", { mint: 0x5FD3A1FF }, "Bank"));
      openPainted([{ id: "Title", ...GILDED }]);
      nameable(followShop("gold"));

      expect(list().slice(0, 6)).toEqual(["Change gold wherever it is used", "Let go of gold, and keep the color", "gold, 0xF2C14EFF", "ink, 0x10141FFF", "Add this color to Bank", "mint, 0x5FD3A1FF"]);
      expect(list()).toHaveLength(15);
      expect(screen.getByText("Game")).toBeDefined();
      expect(screen.getByRole("button", { name: /^gold/ }).getAttribute("aria-pressed")).toBe("true");
    });

    it("should have the color follow the one that is clicked, as its palette has it, and let go of it under a name of its own", () => {
      openPainted([{ id: "Title", ...GILDED }]);
      nameable(followShop("gold", 9));
      fireEvent.click(screen.getByRole("button", { name: /^ink/ }));
      fireEvent.click(screen.getByRole("button", { name: /^Let go/ }));

      expect(follow.mock.calls).toEqual([[followShop("ink")], [null, "Let go of gold"]]);
      expect(onPick).not.toHaveBeenCalled();
    });

    it("should leave the palettes where they are as the project comes to use another one, which is listed first from the next time on", () => {
      const bank = makePalette("bank", { mint: 0x5FD3A1FF }, "Bank");

      openPainted([{ id: "Title", ...GILDED }]);
      keepPalettes(bank);
      nameable(followShop("gold"));

      const names = (): ReadonlyArray<string | null> => screen.getAllByRole("toolbar").map(({ previousElementSibling }) => previousElementSibling?.firstElementChild?.textContent ?? null);

      expect(names()).toEqual(["Los Santos", "Bank"]);
      act(() => openPainted([{ id: "Title", color: 0x5FD3A1FF, named: { color: { palette: "bank", color: "mint" } } }], [bank]));
      expect(names()).toEqual(["Los Santos", "Bank"]);
      cleanup();

      nameable(null);
      expect(names()).toEqual(["Bank", "Los Santos"]);
    });

    it("should have no way into a palette for colors that differ, nor into one that has that very color", () => {
      openPainted([{ id: "Title", ...GILDED }]);
      nameable(null);
      expect(screen.queryByRole("button", { name: /^Add/ })).toBeNull();
      cleanup();

      nameable(null, 0xF2C14EFE);
      expect(screen.getByRole("button", { name: "Add this color to Los Santos" })).toBeDefined();
      cleanup();

      render(<TooltipProvider><ColorPicker color={0xFFFFFFFF} isMixed following={{ named: null, follow, followNew: vi.fn() }} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} /></TooltipProvider>);
      expect(screen.queryByRole("button", { name: /^Add/ })).toBeNull();
      expect(screen.getByText("Mixed")).toBeDefined();
    });

    it("should mark no color of a palette for one that is free and happens to be the same", () => {
      openPainted([{ id: "Title", ...GILDED }]);
      nameable(null);

      expect(screen.getByRole("button", { name: /^gold/ }).getAttribute("aria-pressed")).toBe("false");
      expect(screen.getByText("Not from a palette")).toBeDefined();
    });
  });
});
