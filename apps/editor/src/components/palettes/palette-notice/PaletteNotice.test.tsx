import { undoLabel } from "@satd/history";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { PALETTES_PART } from "../../../core/consts/part.const.ts";
import { EAway } from "../../../core/enums/away.enum.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { usePaletteStore } from "../../../state/palette.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import { useToolStore } from "../../../state/tool.state.ts";
import { GILDED, keepPalettes, makePalette, openPainted, regild, SHOP } from "../../../test/palettes.ts";
import { TooltipProvider } from "../../ui/tooltip.tsx";
import PaletteNotice from "./PaletteNotice.tsx";



const POLICE = makePalette("police", { siren: 0xE5484DFF }, "Police");
const LIME = regild(0x00FF00FF);

/**
 * @description
 * Read the colors of the document
 *
 * @returns The text color of each TextDraw
 */
const colors = (): Array<number> => useDocumentStore.getState().history.present.state.textdraws.map(({ color }) => color);

describe("what is said of a project whose palettes have other colors in this browser", () => {
  beforeAll(async () => {
    await PALETTES_PART.load();
  });

  beforeEach(() => {
    usePaletteStore.setState({ palettes: [] });
    openPainted([{ id: "Title", ...GILDED }, { id: "Price", color: 0xE5484DFF, named: { color: { palette: "police", color: "siren" } } }], [SHOP, POLICE]);
    render(<TooltipProvider><PaletteNotice /></TooltipProvider>);
  });

  it("should be nothing while they are as in the browser, and while the browser does not have one", () => {
    expect(screen.queryByRole("note")).toBeNull();
    act(() => usePaletteStore.setState({ palettes: [SHOP] }));
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("should be nothing while one is typed in and the browser is yet to hear of it, and there once it became another one here or there", () => {
    act(() => {
      usePaletteStore.getState().wait(new Map([["shop", SHOP]]));
      useDocumentStore.getState().change("Edit as text", document => ({ ...document, palettes: [LIME, POLICE] }));
    });
    expect(colors()[0]).toBe(0x00FF00FF);
    expect(screen.queryByRole("note")).toBeNull();

    act(() => keepPalettes(regild(0x0000FFFF)));
    expect(screen.getByRole("note").textContent).toContain("other colors for Los Santos.");

    act(() => {
      keepPalettes(SHOP);
      usePaletteStore.getState().wait(new Map());
    });
    expect(screen.getByRole("note").textContent).toContain("other colors for Los Santos.");
  });

  it("should have one button that brings the project to them as one step, and change nothing before", () => {
    act(() => keepPalettes(LIME));
    expect(screen.getByRole("note").textContent).toContain("This browser has other colors for Los Santos.");
    expect(colors()).toEqual([0xF2C14EFF, 0xE5484DFF]);

    act(() => keepPalettes(makePalette("police", { siren: 0xFF0000FF }, "Police")));
    expect(screen.getByRole("note").textContent).toContain("This browser has other colors for Los Santos and Police.");

    fireEvent.click(screen.getByRole("button", { name: "Use them" }));
    expect(colors()).toEqual([0x00FF00FF, 0xFF0000FF]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Use this browser's colors");
    expect(useDocumentStore.getState().history.past).toHaveLength(1);
    expect(screen.queryByRole("note")).toBeNull();

    act(() => useDocumentStore.getState().undo());
    expect(colors()).toEqual([0xF2C14EFF, 0xE5484DFF]);
    expect(screen.getByRole("note")).toBeDefined();
  });

  it("should be back after it was sent away for the palette that is changed again alone", () => {
    act(() => keepPalettes(LIME));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("note")).toBeNull();

    act(() => keepPalettes(makePalette("police", { siren: 0xFF0000FF }, "Police")));
    expect(screen.getByRole("note").textContent).toContain("other colors for Police.");

    act(() => keepPalettes(regild(0x0000FFFF)));
    expect(screen.getByRole("note").textContent).toContain("other colors for Los Santos and Police.");
  });

  it("should be back once the project was closed and is opened anew", () => {
    const { tabs } = useTabsStore.getState();

    act(() => {
      keepPalettes(LIME);
      useTabsStore.getState().arrange(tabs.map(tab => ({ ...tab, id: useProjectStore.getState().id })));
    });
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    act(() => useTabsStore.getState().arrange(useTabsStore.getState().tabs.map(tab => ({ ...tab, name: "Shop" }))));
    expect(screen.queryByRole("note")).toBeNull();

    act(() => useTabsStore.getState().arrange([]));
    expect(screen.getByRole("note")).toBeDefined();
  });

  it("should not be said of a project another window has, nor of a color while it is dragged", () => {
    act(() => {
      keepPalettes(LIME);
      useProjectStore.setState({ away: EAway.ELSEWHERE });
    });
    expect(screen.queryByRole("note")).toBeNull();

    act(() => {
      keepPalettes(SHOP);
      useProjectStore.setState({ away: null });
    });

    const drag = PALETTES_PART.get()?.dragPalette("shop", "Change gold");

    act(() => drag?.move(() => LIME));
    expect(colors()[0]).toBe(0x00FF00FF);
    expect(screen.queryByRole("note")).toBeNull();
    act(() => drag?.end(true));
    expect(screen.queryByRole("note")).toBeNull();
    expect(useToolStore.getState().held).toBeNull();
  });
});
