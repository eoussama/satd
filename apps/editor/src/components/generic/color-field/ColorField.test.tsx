import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";
import type { JSX } from "react";

import type { IColorFollowing } from "../../../core/types/palette.type.ts";
import type { IColorFieldProps } from "../../../core/types/props/color-field.props.type.ts";

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { COLORS_PART } from "../../../core/consts/part.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EStageTool } from "../../../core/enums/stage-tool.enum.ts";
import { MIXED } from "../../../core/properties/mixed.helper.ts";
import { readSheet } from "../../../core/sheet/reading.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { usePaletteStore } from "../../../state/palette.state.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import { useSampleStore } from "../../../state/sample.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useSheetStore } from "../../../state/sheet.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { follow as followShop, GILDED, keepPalettes, makePalette, openPainted, SHOP } from "../../../test/palettes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import ColorField from "./ColorField.tsx";



const onSet = vi.fn<(color: TColor) => void>();
const onDragStart = vi.fn<() => void>();
const onDrag = vi.fn<(color: TColor) => void>();
const onDragEnd = vi.fn<(keep: boolean) => void>();
const BANK = makePalette("bank", { gold: 0xFFD700FF, mint: 0x5FD3A1FF }, "Bank");
const follow = vi.fn<IColorFollowing["follow"]>();
const followNew = vi.fn<IColorFollowing["followNew"]>();

/**
 * @description
 * Render a field for the color of a text, which is the one a TextDraw starts with
 *
 * @param change - What differs from that field
 * @returns The field the color is typed in
 */
function field(change: Partial<IColorFieldProps> = {}): HTMLInputElement {
  render(
    <TooltipProvider delay={0}>
      <ColorField title="Color" value={0xE1E1E1FF} onSet={onSet} onDragStart={onDragStart} onDrag={onDrag} onDragEnd={onDragEnd} {...change} />
    </TooltipProvider>,
  );

  return screen.getByRole<HTMLInputElement>("textbox", { name: "Color" });
}

/**
 * @description
 * Enter a field and type in it, in place of what it held
 *
 * @param input - The field
 * @param text - What to type
 */
function type(input: HTMLInputElement, text: string): void {
  act(() => input.focus());
  fireEvent.change(input, { target: { value: text } });
}

describe("the color field", () => {
  // It is loaded ahead in the editor, a moment after that shows.
  beforeAll(async () => {
    await COLORS_PART.load();
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should open its picker when the properties are asked for what it is told to answer to, and for nothing else", () => {
    field();
    act(() => usePropertiesStore.getState().ask(EAsk.BOX_COLOR));

    expect(document.querySelector("[data-slot='popover-content']")).toBeNull();

    cleanup();
    field({ asks: EAsk.BOX_COLOR });

    expect(document.querySelector("[data-slot='popover-content']")).not.toBeNull();
    expect(usePropertiesStore.getState().asked).toBeNull();
  });

  describe("showing", () => {
    it("should write the color as Pawn writes it, with every digit", () => {
      expect(field().value).toBe("0xE1E1E1FF");

      field({ title: "Box color", value: 0x80 });

      expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Box color" }).value).toBe("0x00000080");
    });

    it("should show the color on its swatch, alpha included", () => {
      field({ value: 0xFF000080 });

      const swatch = screen.getByRole("button", { name: "Pick the color" }).querySelector("span");

      expect(swatch?.style.backgroundColor).toBe("rgb(255 0 0 / 0.502)");
    });

    it("should be empty and say Mixed for colors that differ, with a swatch that shows no color", () => {
      const input = field({ value: MIXED });
      const swatch = screen.getByRole("button", { name: "Pick the color" }).querySelector("span");

      expect(input.value).toBe("");
      expect(input.placeholder).toBe("Mixed");
      expect(swatch?.hasAttribute("data-mixed")).toBe(true);
      expect(swatch?.style.backgroundColor).toBe("");
    });

    it("should mark the swatch of colors that differ with a color made for the dark squares under it, which are as dark in the light look", () => {
      field({ value: MIXED });

      expect(screen.getByRole("button", { name: "Pick the color" }).querySelector("span")?.className).toContain("var(--wire)");
    });
  });

  describe("typing", () => {
    it("should select the whole color when it is entered, so that typing replaces it", () => {
      const input = field();

      act(() => input.focus());

      expect(input.selectionStart).toBe(0);
      expect(input.selectionEnd).toBe(10);
    });

    it("should set a color typed as Pawn writes it on Enter, and keep the field", () => {
      const input = field();

      type(input, "0xff000080");

      expect(fireEvent.keyDown(input, { key: "Enter" })).toBe(false);
      expect(onSet).toHaveBeenCalledExactlyOnceWith(0xFF000080);
      expect(document.activeElement).toBe(input);
    });

    it("should have all of it selected again once it was set, also where it is written in another way than it was typed, so that what is typed next takes its place", async () => {
      const Owner = (): JSX.Element => {
        const [value, setValue] = useState(0xE1E1E1FF);

        return <TooltipProvider><ColorField title="Color" value={value} onSet={setValue} onDragStart={onDragStart} onDrag={onDrag} onDragEnd={onDragEnd} /></TooltipProvider>;
      };

      render(<Owner />);

      const input = screen.getByRole<HTMLInputElement>("textbox", { name: "Color" });

      type(input, "#36682C");
      input.setSelectionRange(7, 7);
      fireEvent.keyDown(input, { key: "Enter" });
      await act(async () => Promise.resolve());

      expect([input.value, input.selectionStart, input.selectionEnd]).toEqual(["0x36682CFF", 0, 10]);
    });

    it("should take a color typed without its alpha as solid", () => {
      const input = field();

      type(input, "#36682C");
      fireEvent.keyDown(input, { key: "Enter" });
      type(input, "0xB4191D");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onSet.mock.calls).toEqual([[0x36682CFF], [0xB4191DFF]]);
    });

    it("should take a gray typed with nothing before it for the gray it is, though its digits could be a number", () => {
      const input = field();

      type(input, "333333");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onSet).toHaveBeenCalledExactlyOnceWith(0x333333FF);
    });

    it("should read a signed decimal number, as older editors wrote a color", () => {
      const input = field();

      type(input, "-16776961");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onSet).toHaveBeenCalledExactlyOnceWith(0xFF0000FF);
    });

    it("should set what was typed when the field is left", () => {
      const input = field();

      type(input, "0x000000FF");
      act(() => input.blur());

      expect(onSet).toHaveBeenCalledExactlyOnceWith(0x000000FF);
    });

    it("should say that what is not a color is wrong on Enter, and keep it to be fixed", () => {
      const input = field();

      type(input, "red");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(onSet).not.toHaveBeenCalled();
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent).toBe("That is not a color. Write one as 0xRRGGBBAA or #RRGGBB.");
      expect(input.value).toBe("red");

      fireEvent.change(input, { target: { value: "0xFF0000FF" } });

      expect(input.getAttribute("aria-invalid")).toBeNull();
    });

    it("should give up on what is not a color when the field is left", () => {
      const input = field();

      type(input, "red");
      act(() => input.blur());

      expect(onSet).not.toHaveBeenCalled();
      expect(input.value).toBe("0xE1E1E1FF");
    });

    it("should give up on what was typed on Escape, and leave the field", () => {
      const input = field();

      type(input, "0x00000000");

      expect(fireEvent.keyDown(input, { key: "Escape" })).toBe(false);
      expect(onSet).not.toHaveBeenCalled();
      expect(input.value).toBe("0xE1E1E1FF");
      expect(document.activeElement).not.toBe(input);
    });

    it("should keep an Escape that gives up on something typed to itself, and let one through when nothing was typed", () => {
      const input = field();
      const heard = vi.fn();

      document.addEventListener("keydown", heard);
      type(input, "0x00000000");
      fireEvent.keyDown(input, { key: "Escape" });

      expect(heard).not.toHaveBeenCalled();

      fireEvent.keyDown(input, { key: "Escape" });
      document.removeEventListener("keydown", heard);

      expect(heard).toHaveBeenCalledOnce();
    });

    it("should give up on what was typed when the color changes under it, as it does when something else is selected", () => {
      const props = { title: "Color", onSet, onDragStart, onDrag, onDragEnd };
      const { rerender } = render(<ColorField {...props} value={0xE1E1E1FF} />);
      const input = screen.getByRole<HTMLInputElement>("textbox");

      type(input, "0x00FF00FF");
      rerender(<ColorField {...props} value={0x000000FF} />);

      expect(input.value).toBe("0x000000FF");

      act(() => input.blur());

      expect(onSet).not.toHaveBeenCalled();
    });

    it("should set nothing when the field is entered and left with nothing typed", () => {
      const input = field();

      act(() => input.focus());
      act(() => input.blur());

      expect(onSet).not.toHaveBeenCalled();
    });

    it("should say that nothing is typed in it until something is, and again once the browser's own undo brings its color back", () => {
      const input = field();

      expect(input.dataset.settled).toBe("");

      type(input, "red");

      expect(input.dataset.settled).toBeUndefined();

      fireEvent.input(input, { target: { value: "0xE1E1E1FF" }, inputType: "historyUndo" });

      expect(input.dataset.settled).toBe("");
    });
  });

  describe("that can follow a color of a palette", () => {
    /**
     * @description
     * Render a field whose color can follow one of a palette
     *
     * @param named - What it follows, or null for a color that is free
     * @param value - The color, that of the gold of the shop unless given
     * @returns The field
     */
    const nameable = (named: TNullable<INamedColor>, value: IColorFieldProps["value"] = 0xF2C14EFF): HTMLInputElement => field({ value, following: { named, follow, followNew } });

    beforeEach(() => {
      useSheetStore.getState().open(null);
      openPainted([{ id: "Title", ...GILDED }]);
      keepPalettes(BANK);
    });

    it("should say the name of that in place of its number, and be round, which a free one is not", () => {
      expect(nameable(followShop("gold")).value).toBe("gold");
      expect(screen.getByRole("button", { name: "Pick the color" }).className).toContain("rounded-full");
      cleanup();

      expect(nameable(followShop("ink", 224), 0x10141FE0).value).toBe("ink 88%");
      cleanup();

      expect(nameable(null).value).toBe("0xF2C14EFF");
      expect(screen.getByRole("button", { name: "Pick the color" }).className).not.toContain("rounded-full");
      cleanup();

      const mixed = nameable(null, MIXED);

      expect([mixed.value, mixed.placeholder]).toEqual(["", "Mixed"]);
    });

    it("should say which palette it is of only where another one of the project has a color of that name", () => {
      openPainted([{ id: "Title", ...GILDED }, { id: "Sum", color: 0xFFD700FF, named: { color: { palette: "bank", color: "gold" } } }], [SHOP, BANK]);

      expect(nameable(followShop("gold")).value).toBe("Los_Santos.gold");
    });

    it("should say it where the text of the document has a value of that name as well, as the text does", () => {
      const said = (source: string): void => useSheetStore.setState({ said: { reading: readSheet(source), document: useDocumentStore.getState().history.present.state } });
      const input = nameable(followShop("gold"));

      act(() => said("$gold: #F2C14EFF;"));
      expect(input.value).toBe("Los_Santos.gold");
      act(() => said("$row: 24;"));
      expect(input.value).toBe("gold");
    });

    it("should follow what is typed by its name, with an alpha of its own where that says one, and take what reads as a color for one", () => {
      const input = nameable(null, 0x000000FF);

      for (const text of ["gold", "$INK 50%", "Bank.gold", "mint"]) {
        type(input, text);
        fireEvent.keyDown(input, { key: "Enter" });
      }

      expect(follow.mock.calls).toEqual([[followShop("gold")], [followShop("ink", 128)], [{ palette: "bank", color: "gold" }], [{ palette: "bank", color: "mint" }]]);
      expect(onSet).not.toHaveBeenCalled();

      act(() => keepPalettes(makePalette("odd", { facade: 0xFF00FFFF })));
      type(input, "facade");
      fireEvent.keyDown(input, { key: "Enter" });
      expect(onSet).toHaveBeenCalledExactlyOnceWith(0xFACADEFF);

      type(input, "$facade");
      fireEvent.keyDown(input, { key: "Enter" });
      expect(follow).toHaveBeenLastCalledWith({ palette: "odd", color: "facade" });
    });

    it("should change nothing where what it says already is typed over it", () => {
      const input = nameable(followShop("ink", 225), 0x10141FE1);

      type(input, "ink 88");
      type(input, "ink 88%");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(follow).not.toHaveBeenCalled();
      expect(input.value).toBe("ink 88%");
    });

    it("should say that what is neither a color nor a name is wrong, in other words than where there is no palette to have it", () => {
      const say = (input: HTMLInputElement): string | undefined => {
        type(input, "silver");
        fireEvent.keyDown(input, { key: "Enter" });

        return document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent;
      };

      expect(say(nameable(null))).toBe("That is no color and no name in a palette. Write one as 0xRRGGBBAA or #RRGGBB.");
      cleanup();

      openPainted([], []);
      usePaletteStore.setState({ palettes: [] });
      expect(say(nameable(null))).toBe("That is not a color. Write one as 0xRRGGBBAA or #RRGGBB.");
    });

    it("should give up on what was typed when the color is let go of under it, though that is the very same", () => {
      const props = { title: "Color", value: 0xF2C14EFF, onSet, onDragStart, onDrag, onDragEnd };
      const { rerender } = render(<ColorField {...props} following={{ named: followShop("gold"), follow, followNew }} />);
      const input = screen.getByRole<HTMLInputElement>("textbox");

      type(input, "ink");
      rerender(<ColorField {...props} following={{ named: null, follow, followNew }} />);

      expect(input.value).toBe("0xF2C14EFF");
      act(() => input.blur());
      expect(follow).not.toHaveBeenCalled();
    });

    it("should know of no name where the color can follow none", () => {
      const input = field();

      type(input, "gold");
      fireEvent.keyDown(input, { key: "Enter" });

      expect(input.getAttribute("aria-invalid")).toBe("true");
    });
  });

  describe("the picker", () => {
    it("should be closed until the swatch is clicked", () => {
      field();

      expect(screen.queryByRole("slider")).toBeNull();

      fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));

      expect(screen.getByRole("slider", { name: "Alpha" }).getAttribute("aria-valuenow")).toBe("255");
    });

    it("should set a color picked in one go, such as one of the game's", () => {
      field();
      fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));
      fireEvent.click(screen.getByRole("button", { name: /Box color of a new TextDraw/ }));

      expect(onSet).toHaveBeenCalledExactlyOnceWith(0x80808080);
    });

    it("should tell of a drag over it as one gesture", () => {
      field();
      fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));

      const alpha = screen.getByRole("slider", { name: "Alpha" });

      alpha.getBoundingClientRect = () => new DOMRect(0, 0, 200, 12);
      fireEvent.pointerDown(alpha, { button: 0, pointerId: 1, clientX: 100, clientY: 5 });
      fireEvent.pointerUp(alpha, { pointerId: 1 });

      expect(onDragStart).toHaveBeenCalledOnce();
      expect(onDrag).toHaveBeenCalledExactlyOnceWith(0xE1E1E180);
      expect(onDragEnd).toHaveBeenCalledExactlyOnceWith(true);
      expect(onSet).not.toHaveBeenCalled();
    });

    it("should start from white for colors that differ", () => {
      field({ value: MIXED });
      fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));

      expect(screen.getByRole("slider", { name: "Saturation and brightness" }).getAttribute("aria-valuetext")).toBe("Saturation 0%, brightness 100%");
    });

    it("should name its swatch after the color it picks", async () => {
      field();
      field({ title: "Box color" });
      fireEvent.focus(screen.getByRole("button", { name: "Pick the box color" }));

      expect(await screen.findByText("Pick the box color")).toBeDefined();
    });
  });

  describe("taking a color from the canvas", () => {
    it("should close the picker, have the canvas take the keys and the tool take a color for the field, and give the keys back to the swatch", async () => {
      const canvas = document.body.appendChild(Object.assign(document.createElement("div"), { tabIndex: 0 }));
      const give = vi.fn();

      canvas.dataset.slot = "canvas";
      field({ toGoal: back => ({ hint: "Click to take a box color for shop_buy", give, back }) });

      const swatch = screen.getByRole("button", { name: "Pick the color" });

      fireEvent.click(swatch);
      fireEvent.click(await screen.findByRole("button", { name: "Take a color from the canvas" }));

      await waitFor(() => expect(document.querySelector("[data-slot='popover-content']")).toBeNull());
      expect(useToolStore.getState().tool).toBe(EStageTool.COLOR);
      expect(useSampleStore.getState().goal?.hint).toBe("Click to take a box color for shop_buy");
      expect(useSampleStore.getState().goal?.back === swatch).toBe(true);
      expect(document.activeElement === canvas).toBe(true);

      act(() => useToolStore.getState().take(null));
      expect(document.activeElement === swatch).toBe(true);
      canvas.remove();
    });

    it("should be done with the shortcut of the color picker as the user has it, wherever in the picker the keys are, and not where there is no canvas", async () => {
      const goal = { hint: "", give: () => {}, back: null };

      field({ toGoal: () => goal });
      act(() => useSettingsStore.getState().setShortcuts({ [ECommand.COLOR_TOOL]: [{ mod: false, alt: false, shift: false, key: "q" }] }));
      fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));
      fireEvent.keyDown(await screen.findByRole("dialog"), { key: "i", code: "KeyI" });
      expect(useToolStore.getState().tool).toBeNull();

      fireEvent.keyDown(screen.getByRole("dialog"), { key: "q", code: "KeyQ" });
      expect(useToolStore.getState().tool).toBe(EStageTool.COLOR);
      expect(useSampleStore.getState().goal).toBe(goal);

      // The keys are elsewhere still for a moment after the swatch was pressed.
      act(() => useToolStore.getState().take(null));
      fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));
      fireEvent.keyDown(document.body, { key: "q", code: "KeyQ" });
      expect(useSampleStore.getState().goal).toBe(goal);
      cleanup();

      act(() => useToolStore.getState().take(null));
      field();
      fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));
      fireEvent.keyDown(await screen.findByRole("slider", { name: "Hue" }), { key: "q", code: "KeyQ" });
      expect(useToolStore.getState().tool).toBeNull();
    });

    it("should not be offered where there is no canvas to take one from", async () => {
      field();
      fireEvent.click(screen.getByRole("button", { name: "Pick the color" }));

      expect(await screen.findByRole("slider", { name: "Hue" })).toBeDefined();
      expect(screen.queryByRole("button", { name: "Take a color from the canvas" })).toBeNull();
    });
  });
});
