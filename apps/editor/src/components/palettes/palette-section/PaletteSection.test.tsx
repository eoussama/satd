import type { IPalette } from "@satd/model";

import { undoLabel } from "@satd/history";
import { MAX_PALETTE_COLORS } from "@satd/model";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { StrictMode } from "react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { PALETTE_SECTION_PART } from "../../../core/consts/part.const.ts";
import { EAsk } from "../../../core/enums/ask.enum.ts";
import { addEmptyPalette } from "../../../core/palette/section.helper.ts";
import * as toast from "../../../core/toast/toast.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { usePaletteListStore } from "../../../state/palette-list.state.ts";
import { usePaletteStore } from "../../../state/palette.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { usePropertiesStore } from "../../../state/properties.state.ts";
import { giveClipboard } from "../../../test/clipboard.ts";
import { follow, GILDED, keepPalettes, makePalette, openPainted, regild, SHOP } from "../../../test/palettes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PaletteSection from "./PaletteSection.tsx";



const POLICE = makePalette("police", { navy: 0x1B2B5EFF, siren: 0xE5484DFF, badge: 0xD9B44AFF, chalk: 0xF4F6FBFF, sky: 0x6FB7E9FF, night: 0x0A0E17C8, mint: 0x5FD3A1FF }, "Police");

/**
 * @description
 * Render the section
 */
function mount(): void {
  render(<TooltipProvider><PaletteSection /></TooltipProvider>);
}

/**
 * @description
 * Find a button by what it is called, or by the start of that
 *
 * @param name - The name, whole or as a pattern
 * @returns The button
 */
const button = (name: RegExp | string): HTMLElement => screen.getByRole("button", { name });

/**
 * @description
 * Read what a button is described by
 *
 * @param name - What it is called
 * @returns The words, or null where nothing describes it
 */
const readDescription = (name: string): string | null => document.getElementById(button(name).getAttribute("aria-describedby") ?? "")?.textContent ?? null;

/**
 * @description
 * Pick an item of the menu a button opens
 *
 * @param opener - What the button is called
 * @param item - What the item says first
 * @returns A promise that settles once it was picked
 */
async function pick(opener: string, item: RegExp): Promise<void> {
  fireEvent.click(button(opener));
  fireEvent.click(await screen.findByRole("menuitem", { name: item }));
  await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());
}

/**
 * @description
 * Read the palettes of the browser
 *
 * @returns Each by its name, with the names of its colors
 */
const readShared = (): unknown => usePaletteStore.getState().palettes.map(({ colors, name }: IPalette) => [name, ...colors.map(color => color.name)]);

/**
 * @description
 * Tell what the last step is called, and how many there are
 *
 * @returns The two
 */
const steps = (): unknown => [undoLabel(useDocumentStore.getState().history), useDocumentStore.getState().history.past.length];

describe("the section of the palettes", () => {
  beforeAll(async () => {
    await PALETTE_SECTION_PART.load();
  });

  beforeEach(() => {
    vi.restoreAllMocks();
    usePaletteListStore.setState({ opened: new Set(), renaming: null, page: null });
    keepPalettes(POLICE);
    openPainted([{ id: "Title", ...GILDED }]);
  });

  it("should be its heading and the way to make one where there is none, and nothing else", () => {
    localStorage.clear();
    openPainted([], []);
    usePaletteStore.setState({ palettes: [] });
    mount();

    expect(screen.getByRole("region", { name: "Palettes" }).textContent).toBe("Palettes");
    expect(screen.getAllByRole("button")).toEqual([button("New palette")]);
  });

  it("should say so while the browser does not keep what is done to them, and nothing of it otherwise", () => {
    mount();

    const line = document.querySelector("[data-slot=palettes-unkept][aria-live=polite]")!;

    expect(line.textContent).toBe("");
    act(() => usePaletteStore.setState({ isKept: false }));
    expect(line.textContent).toBe("This browser does not keep changes to palettes. A project keeps those it uses.");
    act(() => keepPalettes(POLICE));
    expect(line.textContent).toBe("");
  });

  it("should list those of the project before the others, closed, with the first five of their colors and how many more there are", () => {
    mount();

    const [shop, police] = screen.getAllByRole("group");

    expect([shop, police].map(group => group?.getAttribute("aria-label"))).toEqual(["Los Santos", "Police"]);
    expect([button("Los Santos, 2 colors"), button("Police, 7 colors")].map(row => row.getAttribute("aria-expanded"))).toEqual(["false", "false"]);
    expect(police?.querySelectorAll("[data-slot=color-dot]")).toHaveLength(5);
    expect(police?.textContent).toBe("Police+2");
  });

  it("should open one with a click, whose colors are one stop of the Tab key and gone through with the arrow keys", () => {
    mount();
    fireEvent.click(button("Los Santos, 2 colors"));

    const rows = within(screen.getByRole("toolbar", { name: "Colors of Los Santos" })).getAllByRole("button");

    expect(rows.map(row => row.textContent)).toEqual(["gold 0xF2C14EFF", "ink 0x10141FFF"]);
    expect(rows.map(row => row.tabIndex)).toEqual([0, -1]);
    act(() => rows[0]!.focus());
    fireEvent.keyDown(rows[0]!, { key: "ArrowDown" });
    expect(document.activeElement).toBe(rows[1]);
    expect(rows.map(row => row.tabIndex)).toEqual([-1, 0]);
    fireEvent.keyDown(rows[1]!, { key: "Home" });
    expect(document.activeElement).toBe(rows[0]);
  });

  it("should open the page of a color with its value first, and close it with the same row", async () => {
    mount();
    fireEvent.click(button("Los Santos, 2 colors"));
    fireEvent.click(button(/^gold/));

    expect(await screen.findByRole("dialog", { name: "gold" })).toBeDefined();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Value" })));

    fireEvent.click(button(/^gold/));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("should give the keys to the color after one that is taken out, to the one before the last, and to the palette after the only one", async () => {
    mount();
    fireEvent.click(button("Los Santos, 2 colors"));
    fireEvent.click(button(/^gold/));
    fireEvent.click(await screen.findByRole("button", { name: "Delete gold" }));
    await waitFor(() => expect(document.activeElement?.textContent).toBe("ink 0x10141FFF"));

    fireEvent.click(button(/^ink/));
    fireEvent.click(await screen.findByRole("button", { name: "Delete ink" }));
    await waitFor(() => expect(document.activeElement).toBe(button("Los Santos, 0 colors")));
    expect(steps()).toEqual(["Delete ink", 2]);
  });

  it("should put a white color into one, which opens for it, and ask for its name, which is of the same step", async () => {
    mount();
    fireEvent.click(button("Add a color to Police"));

    const name = await screen.findByRole<HTMLInputElement>("textbox", { name: "Name of the color" });

    await waitFor(() => expect(document.activeElement).toBe(name));
    expect(name.value).toBe("white");
    expect(button(/^Police/).getAttribute("aria-expanded")).toBe("true");
    fireEvent.change(name, { target: { value: "paper" } });
    fireEvent.keyDown(name, { key: "Enter" });

    expect(steps()).toEqual(["Add color", 1]);
    expect(readShared()).toEqual([["Police", "navy", "siren", "badge", "chalk", "sky", "night", "mint", "paper"], ["Los Santos", "gold", "ink"]]);
  });

  it("should add no color to one that has as many as it can, and say why", async () => {
    act(() => keepPalettes(makePalette("full", Object.fromEntries(Array.from({ length: MAX_PALETTE_COLORS }, (_, index) => [`c${index}`, index])), "Full")));
    mount();

    const add = button("Add a color to Full");

    expect(add.getAttribute("aria-disabled")).toBe("true");
    expect(button("Add a color to Police").getAttribute("aria-disabled")).not.toBe("true");
    act(() => add.focus());
    expect(await screen.findByText("A palette has 256 colors at most")).not.toBeNull();
    fireEvent.click(add);
    expect(steps()).toEqual([null, 0]);
  });

  it("should rename one from its menu, with F2 and with a double click, and have its row take the keys again", async () => {
    mount();
    await pick("More of Los Santos", /^Rename/);

    const field = (): HTMLInputElement => screen.getByRole<HTMLInputElement>("textbox", { name: "Name of the palette" });

    await waitFor(() => expect(document.activeElement).toBe(field()));
    expect([field().value, field().selectionEnd]).toEqual(["Los Santos", 10]);
    fireEvent.change(field(), { target: { value: "  San   Fierro " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(steps()).toEqual(["Rename Los Santos", 1]);
    expect(document.activeElement).toBe(button(/^San Fierro|^San {3}Fierro/));

    fireEvent.keyDown(document.activeElement!, { key: "F2" });
    fireEvent.change(field(), { target: { value: " " } });
    fireEvent.keyDown(field(), { key: "Enter" });
    fireEvent.doubleClick(button(/^Police/).querySelector("[data-slot=palette-fold]")!);
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.doubleClick(button(/^Police/));
    fireEvent.change(field(), { target: { value: "Army" } });
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(steps()).toEqual(["Rename Los Santos", 1]);
  });

  it("should have a name another palette has get a number behind it, and leave one that is typed as it was", () => {
    mount();
    fireEvent.doubleClick(button(/^Police/));

    const field = (): HTMLElement => screen.getByRole("textbox", { name: "Name of the palette" });

    fireEvent.change(field(), { target: { value: "Los Santos" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(steps()).toEqual(["Rename Police", 1]);
    fireEvent.doubleClick(button(/^Los Santos 2/));
    fireEvent.change(field(), { target: { value: "Los Santos 2" } });
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(steps()).toEqual(["Rename Police", 1]);
  });

  it("should copy one as text from its menu, as the project has it, right under the way to rename it", async () => {
    const clipboard = giveClipboard();

    keepPalettes(regild(0x00FF00FF));
    mount();
    fireEvent.click(button("More of Los Santos"));
    expect((await screen.findAllByRole("menuitem")).map(item => item.textContent)).toEqual(["Rename", "Copy as text", "Use this one in this browser", "Delete"]);

    fireEvent.click(screen.getByRole("menuitem", { name: "Copy as text" }));
    await waitFor(() => expect(clipboard.text).toBe("@palette \"Los Santos\" {\n  $gold: #F2C14EFF;\n  $ink: #10141FFF;\n}\n"));
    await waitFor(() => expect(document.activeElement).toBe(button("More of Los Santos")));
    expect(steps()).toEqual([null, 0]);
    vi.unstubAllGlobals();
  });

  it("should take one out at once and say that its colors stay, with the keys at the one after it", async () => {
    const notify = vi.spyOn(toast, "notify");

    mount();
    await pick("More of Los Santos", /^Delete/);

    expect(notify).toHaveBeenCalledExactlyOnceWith("Deleted Los Santos. Where it was used the colors stay.");
    expect(readShared()).toEqual([["Police", "navy", "siren", "badge", "chalk", "sky", "night", "mint"]]);
    expect(useDocumentStore.getState().history.present.state.textdraws[0]).toMatchObject({ color: 0xF2C14EFF });
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.named).toBeUndefined();
    await waitFor(() => expect(document.activeElement).toBe(button(/^Police/)));

    act(() => useDocumentStore.getState().undo());
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.named).toEqual({ color: follow("gold") });
  });

  it("should say under a palette that the browser has other colors for it, and bring the two together either way", async () => {
    keepPalettes(regild(0x00FF00FF));
    mount();

    const color = (): number | undefined => useDocumentStore.getState().history.present.state.textdraws[0]?.color;

    expect(readDescription("Los Santos, 2 colors")).toBe("Not as in this browser.");
    expect(readDescription("Police, 7 colors")).toBeNull();
    fireEvent.click(button("Use those"));
    expect(color()).toBe(0x00FF00FF);
    expect(document.activeElement).toBe(button("Los Santos, 2 colors"));
    expect(screen.queryByText("Not as in this browser.")).toBeNull();

    act(() => useDocumentStore.getState().undo());
    expect(color()).toBe(0xF2C14EFF);
    await pick("More of Los Santos", /^Use this one in this browser/);
    expect(usePaletteStore.getState().palettes.find(({ id }) => id === "shop")?.colors[0]?.color).toBe(0xF2C14EFF);
    expect(screen.queryByText("Not as in this browser.")).toBeNull();
  });

  it("should say under a palette that the browser does not have it, on a prefab too, and have the browser keep it", () => {
    usePaletteStore.getState().put("shop", null);
    mount();

    expect(readDescription("Los Santos, 2 colors")).toBe("Only in this project.");
    act(() => useProjectStore.setState({ prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } }));
    expect(readDescription("Los Santos, 2 colors")).toBe("Only in this prefab.");
    act(() => useProjectStore.setState({ prefab: null }));

    fireEvent.click(button("Keep in this browser"));
    expect(readShared()).toEqual([["Police", "navy", "siren", "badge", "chalk", "sky", "night", "mint"], ["Los Santos", "gold", "ink"]]);
    expect(steps()).toEqual(["Add Los Santos", 1]);
    expect(readDescription("Los Santos, 2 colors")).toBeNull();
    expect(document.activeElement).toBe(button("Los Santos, 2 colors"));
  });

  it("should not go on with a name or a page that went with what it is of, once that is back", async () => {
    mount();
    await pick("New palette", /^Empty/);
    act(() => useDocumentStore.getState().undo());
    act(() => usePaletteStore.getState().put(usePaletteListStore.getState().renaming?.id ?? "", null));
    expect(usePaletteListStore.getState().renaming).toBeNull();

    fireEvent.click(button("Los Santos, 2 colors"));
    fireEvent.click(button(/^ink/));
    await screen.findByRole("dialog", { name: "ink" });
    act(() => openPainted([{ id: "Title" }], [{ ...SHOP, colors: SHOP.colors.slice(0, 1) }]));
    expect(usePaletteListStore.getState().page).toBeNull();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("should open no page and ask for no name by itself once it shows again, after it went with either of them there", async () => {
    act(() => usePaletteListStore.getState().rename({ id: "police", mergeKey: null }));

    const { unmount } = render(<StrictMode><TooltipProvider><PaletteSection /></TooltipProvider></StrictMode>);

    await act(async () => Promise.resolve());
    expect(screen.getByRole("textbox", { name: "Name of the palette" })).toBe(document.activeElement);
    fireEvent.click(button("Los Santos, 2 colors"));
    fireEvent.click(button("gold 0xF2C14EFF"));
    await waitFor(() => expect(screen.getByRole("dialog", { name: "gold" })).not.toBeNull());
    act(() => usePaletteListStore.getState().rename({ id: "police", mergeKey: null }));
    unmount();
    await act(async () => Promise.resolve());

    const { opened, page, renaming } = usePaletteListStore.getState();

    expect([page, renaming, [...opened]]).toEqual([null, null, [SHOP.id]]);
  });

  it("should have the keys at its first palette when it is asked for from elsewhere, and at the way to make one where there is none", () => {
    mount();
    act(() => usePropertiesStore.getState().ask(EAsk.PALETTES));
    expect(document.activeElement).toBe(button("Los Santos, 2 colors"));
    expect(usePropertiesStore.getState().asked).toBeNull();

    act(() => {
      openPainted([], []);
      usePaletteStore.setState({ palettes: [] });
      usePropertiesStore.getState().ask(EAsk.PALETTES);
    });
    expect(document.activeElement).toBe(button("New palette"));
  });

  it("should leave the keys to the name of a palette that is made as it is asked for", () => {
    act(() => {
      usePropertiesStore.getState().ask(EAsk.PALETTES);
      addEmptyPalette();
    });
    mount();

    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Name of the palette" }));
    expect(usePropertiesStore.getState().asked).toBeNull();
  });

  it("should make an empty one that is open, whose name is asked for and is of the same step", async () => {
    mount();
    await pick("New palette", /^Empty/);

    const field = screen.getByRole<HTMLInputElement>("textbox", { name: "Name of the palette" });

    expect(field.value).toBe("Palette 1");
    fireEvent.change(field, { target: { value: "Bank" } });
    fireEvent.keyDown(field, { key: "Enter" });

    expect(readShared()).toEqual([["Police", "navy", "siren", "badge", "chalk", "sky", "night", "mint"], ["Los Santos", "gold", "ink"], ["Bank"]]);
    expect(steps()).toEqual(["Add Bank", 1]);
    expect(button("Bank, 0 colors").getAttribute("aria-expanded")).toBe("true");
  });

  it("should make one of the colors of the project, called as that is, unless it has none of its own, which it says", async () => {
    mount();
    fireEvent.click(button("New palette"));

    const item = await screen.findByRole("menuitem", { name: /^From this project's colors/ });

    expect(item.textContent).toBe("From this project's colorsNo colors of its own yet");
    expect(item.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(item, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("menu")).toBeNull());

    act(() => openPainted([{ id: "Title", color: 0xFF0000FF }, { id: "Price", color: 0xFF000080 }], [SHOP]));
    await pick("New palette", /^From this/);

    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Name of the palette" }).value).toBe("Weapon shop");
    expect(steps()).toEqual(["Make a palette", 1]);
    expect(useDocumentStore.getState().history.present.state.textdraws.map(({ color, named }) => [color, named?.color?.color, named?.color?.alpha])).toEqual([[0xFF0000FF, "red", undefined], [0xFF000080, "red", 0x80]]);
  });
});
