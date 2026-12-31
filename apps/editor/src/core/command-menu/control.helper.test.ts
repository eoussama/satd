import type { IMenuChoice, IMenuColor, IMenuNumbers, IMenuSwitch, IMenuText } from "../types/menu.type.ts";

import { describe, expect, it, vi } from "vitest";

import { findRow, toRows } from "../../test/menu.ts";
import { follow, GILDED, keepPalettes, makePalette, openPainted, SHOP } from "../../test/palettes.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { describeControl, readTypedValue, toChoiceItems, toControlItem, toControlPage } from "./control.helper.ts";



const BASE = { id: "it", title: "It", group: EMenuGroup.SETTINGS } as const;

/**
 * @description
 * Make something that is set to one of a few values
 *
 * @param change - What differs
 * @returns The control, and what is called as each value is set and shown
 */
function choice(change: Partial<IMenuChoice> = {}): IMenuChoice & { readonly set: ReturnType<typeof vi.fn>; readonly show: ReturnType<typeof vi.fn> } {
  const [set, show] = [vi.fn(), vi.fn()];
  const options = [["1", "Left", "Side"], ["2", "Center", "Middle"], ["3", "Right", "Side"]].map(([id = "", label = "", heading]) => ({ id, label, heading, set: () => set(id), show: () => show(id) }));

  return { ...BASE, kind: EMenuControl.CHOICE, options: () => options, read: () => "2", ...change, set, show };
}

/**
 * @description
 * Make something that is set to two numbers
 *
 * @param change - What differs
 * @returns The control
 */
function numbers(change: Partial<IMenuNumbers> = {}): IMenuNumbers & { readonly write: ReturnType<typeof vi.fn> } {
  const write = vi.fn();

  return {
    ...BASE,
    kind: EMenuControl.NUMBERS,
    parts: [{ label: "x", limits: { min: 0, max: 100, integer: true } }, { label: "y", limits: {} }],
    example: "3 4",
    read: () => [3, 4],
    ...change,
    write,
  };
}

describe("what the command menu sets", () => {
  describe("something that is on or off", () => {
    const write = vi.fn();
    const control: IMenuSwitch = { ...BASE, kind: EMenuControl.SWITCH, read: () => false, write };

    it("should be switched where it is listed, with the menu staying open", () => {
      const item = toControlItem(control);

      expect(item).toMatchObject({ id: "it", title: "It", active: false, stays: true });
      expect(item.open).toBeUndefined();

      item.run?.();

      expect(write).toHaveBeenLastCalledWith(true);
    });

    it("should be turned off when it is on, and on when it differs among what it is set for", () => {
      toControlItem({ ...control, read: () => true }).run?.();

      expect(write).toHaveBeenLastCalledWith(false);

      const mixed = toControlItem({ ...control, read: () => null });

      expect(mixed.active).toBeNull();

      mixed.run?.();

      expect(write).toHaveBeenLastCalledWith(true);
    });

    it("should be set by what is typed after its name", () => {
      const [item] = readTypedValue(control, "on");

      expect(item?.title).toBe("It: On");

      item?.run?.();

      expect(write).toHaveBeenLastCalledWith(true);
      expect(readTypedValue(control, "maybe")).toEqual([]);
    });
  });

  describe("something with a few values", () => {
    it("should say its value, and open its values one level down under their headings", () => {
      const control = choice();
      const item = toControlItem(control);
      const page = item.open?.();
      const listing = page?.list("");

      expect(item).toMatchObject({ value: "Center" });
      expect(page).toMatchObject({ id: "it", title: "It" });
      expect(listing?.sections.map(section => [section.title, section.rows.map(row => row.title)])).toEqual([["Side", ["Left", "Right"]], ["Middle", ["Center"]]]);
      expect(page?.chosen?.()).toBe("it=2");
    });

    it("should set a value and show one", () => {
      const control = choice();
      const row = findRow(toRows(toControlPage(control).list("")), "it=3");

      row.show?.();

      expect(control.show).toHaveBeenCalledWith("3");
      expect(control.set).not.toHaveBeenCalled();

      row.run?.();

      expect(control.set).toHaveBeenCalledWith("3");
      expect(row).toMatchObject({ noted: "it", returns: true });
      expect(row.said?.()).toBe("It: Right");
    });

    it("should say that its value differs", () => {
      expect(describeControl(choice({ read: () => null }))).toBe("Mixed");
    });

    it("should find a value by what is typed after its name", () => {
      expect(readTypedValue(choice(), "rig").map(item => item.title)).toEqual(["It: Right"]);
      expect(readTypedValue(choice(), "zebra")).toEqual([]);
    });

    it("should have its values found by their own names beside everything else, and only then", () => {
      expect(toChoiceItems(choice())).toHaveLength(3);
      expect(toChoiceItems(choice())[0]).toMatchObject({ title: "It: Left", sought: "Left", rare: true });
      expect(toChoiceItems(numbers())).toEqual([]);
      expect(toChoiceItems(choice({ options: () => Array.from({ length: 200 }, (_, index) => ({ id: String(index), label: `Color ${index}`, set: () => {} })) }))).toEqual([]);
    });

    it("should take a value that is typed and not listed, first and once", () => {
      const take = (text: string): ReturnType<NonNullable<IMenuChoice["take"]>> => /^\d+$/.test(text) ? { id: text, label: `Number ${text}`, set: () => {} } : null;
      const page = toControlPage(choice({ take }));

      expect(toRows(page.list("99")).map(row => row.title)).toEqual(["Number 99"]);
      expect(toRows(page.list("left")).map(row => row.title)).toEqual(["Left"]);
      expect(readTypedValue(choice({ take }), "99").map(item => item.title)).toEqual(["It: Number 99"]);
    });

    it("should list what else is done in the same place after the values", () => {
      const page = toControlPage(choice({ others: () => [{ id: "other", title: "Another way", group: EMenuGroup.VIEW }] }));

      expect(toRows(page.list("")).at(-1)?.id).toBe("other");
      expect(toRows(page.list("another")).map(row => row.id)).toEqual(["other"]);
    });
  });

  describe("numbers", () => {
    it("should be said, and typed one level down, each within its limits", () => {
      const control = numbers();
      const page = toControlPage(control);
      const [row] = toRows(page.list("250 1.5"));

      expect(toControlItem(control).value).toBe("3, 4");
      expect(page.placeholder).toBe("3, 4");
      expect(page.list("").note).toBe("Type x and y, as in 3 4");
      expect(row?.title).toBe("Set it to 100, 1.5");

      row?.run?.();

      expect(control.write).toHaveBeenCalledWith([100, 1.5]);
    });

    it("should say what to type for as long as there are not just as many", () => {
      expect(toControlPage(numbers()).list("5")).toEqual({ sections: [], note: "Type x and y, as in 3 4" });
    });

    it("should offer values to pick from until something is typed", () => {
      const page = toControlPage(numbers({ offers: [{ values: [1, 2], hint: "Small" }, { values: [3, 4] }] }));

      expect(toRows(page.list("")).map(row => [row.title, row.value])).toEqual([["1, 2", "Small"], ["3, 4", undefined]]);
      expect(page.chosen?.()).toBe("it=3 4");
      expect(toRows(page.list("7 8")).map(row => row.title)).toEqual(["Set it to 7, 8"]);
    });

    it("should offer them by what people call them too, on their level and among everything", () => {
      const named = numbers({ offers: [{ values: [1, 2], hint: "4:3", names: ["Small one", "SD"] }, { values: [3, 4], hint: "16:9", names: ["10p"] }] });
      const page = toControlPage(named);

      expect(toRows(page.list("sd")).map(row => row.title)).toEqual(["1, 2"]);
      expect(toRows(page.list("smallone")).map(row => row.title)).toEqual(["1, 2"]);
      expect(toRows(page.list("16:9")).map(row => row.title)).toEqual(["3, 4"]);
      expect(toRows(page.list("10"))).toEqual([]);
      expect(readTypedValue(named, "10p").map(row => row.title)).toEqual(["It: 3, 4"]);
      expect(toChoiceItems(named).map(({ title, sought, words, rare }) => [title, sought, words, rare])).toEqual([["It: 1, 2", "Small one", "SD", true], ["It: 3, 4", "10p", "", true]]);
    });

    it("should say which of them differ", () => {
      expect(describeControl(numbers({ read: () => [null, 4] }))).toBe("Mixed, 4");
    });

    it("should take the sign of a percentage only where it is one", () => {
      const parts = [{ label: "a number", limits: {} }];

      expect(readTypedValue(numbers({ parts }), "150%")).toEqual([]);
      expect(readTypedValue(numbers({ parts, isPercent: true, format: ([value = 0]) => `${value}%` }), "150%").map(item => item.title)).toEqual(["It: 150%"]);
    });
  });

  describe("a color", () => {
    const write = vi.fn();
    const control: IMenuColor = { ...BASE, kind: EMenuControl.COLOR, read: () => 0xFF0000FF, write };

    it("should be said with a swatch of it", () => {
      expect(toControlItem(control)).toMatchObject({ value: "0xFF0000FF", swatch: 0xFF0000FF });
    });

    it("should be typed, or picked by its name", () => {
      const page = toControlPage(control);

      toRows(page.list("#F2C14E"))[0]?.run?.();

      expect(write).toHaveBeenLastCalledWith(0xF2C14EFF);

      const [gold] = toRows(page.list("gold"));

      expect(gold?.title).toBe("Set it to 0xFFD700FF");
      expect(toRows(page.list("goldenr")).map(row => row.title)).toContain("Goldenrod");
    });

    it("should be taken for no name while its digits are typed", () => {
      expect(["#", "#F", "#F2C14", "0x"].map(text => toControlPage(control).list(text))).toEqual(Array.from({ length: 4 }, () => ({ sections: [], note: "Type a color, as in #F2C14E or 0xF2C14EFF" })));
    });

    it("should be told by the name its field has for what it follows, whatever palettes the browser has besides", () => {
      const following = { read: () => follow("gold", 128), write: vi.fn(), show: vi.fn() };

      openPainted([{ id: "Title", ...GILDED }]);
      keepPalettes(makePalette("bank", { gold: 0xFFD700FF }, "Bank"));

      expect(describeControl({ ...control, following })).toBe("gold 50%");
      expect(describeControl({ ...control, following: { ...following, read: () => null } })).toBe("0xFF0000FF");
      openPainted([{ id: "Title", ...GILDED }, { id: "Sum", named: { color: { palette: "bank", color: "gold" } } }], [SHOP, makePalette("bank", { gold: 0xFFD700FF }, "Bank")]);
      expect(describeControl({ ...control, following })).toBe("Los_Santos.gold 50%");
    });

    it("should have the color that is set first among those that are listed", () => {
      const page = toControlPage(control);

      expect(page.list("").sections.map(section => section.title)).toEqual(["In the document", "By name"]);
      expect(toRows(page.list(""))[0]?.id).toBe(page.chosen?.());
    });

    it("should take six digits for a color though none of them is a letter, and eight that start with a 0", () => {
      expect(["333333", "00000000"].map(text => readTypedValue(control, text).map(row => row.title))).toEqual([["It: 0x333333FF"], ["It: 0x00000000"]]);
    });

    it("should not take a number for a color when it is typed after its name", () => {
      expect(readTypedValue(control, "500")).toEqual([]);
      expect(readTypedValue(control, "red").map(item => item.title)).toEqual(["It: 0xFF0000FF"]);
    });
  });

  describe("a text", () => {
    const write = vi.fn();
    const control: IMenuText = { ...BASE, kind: EMenuControl.TEXT, read: () => "Speed", write, check: text => text === "bad" ? "It is no good" : null };

    it("should stand in the field, to be replaced", () => {
      expect(toControlPage(control)).toMatchObject({ start: "Speed", isReplaced: true });
    });

    it("should be set to what is typed, just as it is typed", () => {
      const [row] = toRows(toControlPage(control).list(" ~r~Speed  "));

      row?.run?.();

      expect(row?.title).toBe("Set it to “ ~r~Speed  ”");
      expect(write).toHaveBeenLastCalledWith(" ~r~Speed  ");
    });

    it("should say what is wrong with it, and not show it then", () => {
      const [row] = toRows(toControlPage(control).list("bad"));

      expect(row?.problem).toBe("It is no good");
      expect(row?.show).toBeUndefined();
    });

    it("should be cut where it is long", () => {
      expect(describeControl({ ...control, read: () => "a".repeat(200) })).toHaveLength(61);
    });
  });

  it("should say why something cannot be set now", () => {
    expect(toControlItem(choice({ problem: () => "Nothing is selected" })).problem).toBe("Nothing is selected");
    expect(readTypedValue(numbers({ problem: () => "Nothing is selected" }), "1 2")[0]?.problem).toBe("Nothing is selected");
  });
});
