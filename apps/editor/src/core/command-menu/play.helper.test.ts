import { afterEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePlayStore } from "../../state/play.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { follow, GILDED, keepPalettes, openPainted, SHOP } from "../../test/palettes.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { showOnly } from "../project/shown.helper.ts";
import { listOwnItems } from "./root.helper.ts";



/**
 * @description
 * Find a row of the menu
 *
 * @param id - The id of the row
 * @returns The row
 */
function row(id: string): ReturnType<typeof listOwnItems>[number] {
  const found = listOwnItems().find(item => item.id === id);

  if (found === undefined) {
    throw new Error(`The menu has no row called ${id}`);
  }

  return found;
}

describe("the preview in the command menu", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("should switch the selecting and the rectangles that react", () => {
    expect([row("view:selecting").active, row("view:click-areas").active]).toEqual([true, false]);

    row("view:selecting").run?.();
    row("view:click-areas").run?.();

    expect(usePlayStore.getState()).toMatchObject({ isSelecting: false, showsAreas: true });
    expect([row("view:selecting").active, row("view:click-areas").active]).toEqual([false, true]);
  });

  it("should have the hover color follow a color of a palette, which shows as it is gone through with nothing of the project another", () => {
    keepPalettes(SHOP);

    const page = row("view:hover-color").open?.();
    const [gold] = page?.list("gold").sections.flatMap(section => section.rows) ?? [];
    const before = useDocumentStore.getState().history;
    const putBack = page?.trial?.();

    showOnly(() => gold?.show?.());
    expect(useViewStore.getState()).toMatchObject({ hoverColor: 0xF2C14EFF, hoverNamed: follow("gold") });
    expect(row("view:hover-color").value).toBe("0xFFD166FF");
    showOnly(() => putBack?.());
    expect(useViewStore.getState()).toMatchObject({ hoverColor: 0xFFD166FF, hoverNamed: null });
    expect(useDocumentStore.getState().history).toBe(before);

    gold?.run?.();
    expect(row("view:hover-color")).toMatchObject({ value: "gold", isNamed: true });
    expect(page?.chosen?.()).toBe(gold?.id);
    expect(useDocumentStore.getState().history.present.state.palettes).toEqual([SHOP]);
  });

  it("should set the hover color of the project by what is typed", () => {
    const [found] = row("view:hover-color").open?.().list("#FF0000").sections.flatMap(section => section.rows) ?? [];

    found?.run?.();

    expect(useViewStore.getState().hoverColor).toBe(0xFF0000FF);
    expect(row("view:hover-color").value).toBe("0xFF0000FF");
  });

  it("should copy the line that starts the selection, with that color", () => {
    const writeText = vi.fn(async () => Promise.resolve());

    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    useViewStore.getState().setHoverColor(0x00FF0080);
    row("view:copy-select").run?.();

    expect(writeText).toHaveBeenCalledWith("SelectTextDraw(playerid, 0x00FF0080);");

    openPainted([{ id: "Title", ...GILDED }]);
    useViewStore.getState().setHoverColor(0xF2C14EFF, follow("gold"));
    useExportStore.getState().setPawn({ paletteColors: EPaletteColors.NAMES });
    expect(row("view:copy-select").value).toBe("SelectTextDraw(playerid, TD_COLOR_GOLD);");
  });
});
