import type { IPalette, IPaletteColor } from "@satd/model";

import { createTextDraw, EFont, EIssueCode, EScope, ESeverity, withPaletteColor } from "@satd/model";
import { EAxis } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { GILDED, makePalette, openPainted } from "../../test/palettes.ts";
import { addSprite } from "../../test/pointer.ts";
import { addNewTextDraw } from "../commands/create.helper.ts";
import { ANNOUNCE_REST } from "../consts/announce.const.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { giveName } from "../document/rename.helper.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { giveGroupName, groupSelection, selectInside, ungroupSelection } from "../group/change.helper.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { addGuide, changeGuide, clearGuides, readSelectedGuide } from "../guide/change.helper.ts";
import { shiftTextDraws } from "../move/move.helper.ts";
import { askGrid, cancelGrid, keepGrid, openGrid } from "../repeat/session.helper.ts";
import { giveColor } from "../sample/give.helper.ts";
import { watchChanges } from "./watch.helper.ts";



/**
 * @description
 * Make a picture of 64 by 64 units
 *
 * @param id - Its id, which is its name too
 * @param x - Where it is across the canvas
 * @returns The picture
 */
function icon(id: string, x: number): ReturnType<typeof createTextDraw> {
  return createTextDraw({ id, name: id, font: EFont.SPRITE, text: "hud:radardisc", position: { x, y: 20 }, textSize: { x: 64, y: 64 } });
}

/**
 * @description
 * Read what was said since it was read last, once everything has rested
 *
 * @returns The words, or null when nothing was said
 */
function hear(): string | null {
  const last = useAnnounceStore.getState().said.at(-1);

  vi.advanceTimersByTime(ANNOUNCE_REST);

  const said = useAnnounceStore.getState().said.at(-1);

  return said === last ? null : said?.message ?? null;
}

describe("what a screen reader is told of what changes", () => {
  let stop: () => void = () => {};

  beforeEach(() => {
    vi.useFakeTimers();
    useViewStore.getState().setScreen({ width: 640, height: 448 });
    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [icon("A", 10), icon("B", 100), icon("C", 200)] }));
    stop = watchChanges();
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("should be what was selected, by its name and its kind, or how many were", () => {
    useDocumentStore.getState().select(["A"]);
    expect(hear()).toBe("A selected, sprite");

    useDocumentStore.getState().select(["A", "B"]);
    expect(hear()).toBe("2 TextDraws selected");

    useDocumentStore.getState().select([]);
    expect(hear()).toBe("Nothing selected");
  });

  it("should be what a tool that is taken up draws with, that it is put down, and what was drawn alone", () => {
    useToolStore.getState().take(ETextDrawKind.BOX);
    expect(hear()).toBe("Drag to draw a box. Click for the usual size. Enter for the middle");

    useToolStore.getState().take(null);
    expect(hear()).toBe("Drawing is off");

    useToolStore.getState().take(ETextDrawKind.SPRITE);
    hear();
    addNewTextDraw(ETextDrawKind.SPRITE);
    expect(hear()).toBe("TextDraw1 added, sprite");
  });

  it("should be what a tool that draws nothing does, that it is put down, and nothing of a change beside it as of one it made", () => {
    useToolStore.getState().take(EStageTool.ZOOM);
    expect(hear()).toBe("Click to zoom in there. Alt and click to zoom out, drag to fill the view with a frame");

    document.body.innerHTML = "<input>";
    document.querySelector("input")?.focus();
    addSprite("New", 0, 0);
    useToolStore.getState().take(null);
    expect(hear()).toBe("Zooming is off");
  });

  it("should be what a color that was taken changed, and not that the tool was put down with that", () => {
    useDocumentStore.getState().select(["A"]);
    useToolStore.getState().take(EStageTool.COLOR);
    expect(hear()).toBe("Click to take a tint for A. The arrow keys go by a pixel, Enter takes it. A selected, sprite");

    giveColor({ color: 0xF2C14EFF, isGiven: true });
    useToolStore.getState().take(null);
    expect(hear()).toBe("Done: change tint");
  });

  it("should be what was drawn too where its color opens at once and has the focus by then", () => {
    document.body.innerHTML = "<div role='slider' tabindex='0'></div>";
    useToolStore.getState().take(ETextDrawKind.BOX);
    hear();
    addNewTextDraw(ETextDrawKind.BOX);
    document.querySelector<HTMLElement>("[role=slider]")?.focus();
    expect(hear()).toBe("TextDraw1 added, box");
  });

  it("should be how the model of a preview is turned and how near it is", () => {
    const car = createTextDraw({ id: "Car", name: "Car", font: EFont.PREVIEW, preview: { model: 411, rotation: { x: 0, y: 0, z: 0 }, zoom: 1 } });
    const turn = (preview: Partial<typeof car.preview>): void => useDocumentStore.getState().change("Rotate model", document => ({
      ...document,
      textdraws: document.textdraws.map(textdraw => textdraw.id === "Car" ? { ...textdraw, preview: { ...textdraw.preview, ...preview } } : textdraw),
    }));

    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [car] }), null, ["Car"]);
    hear();

    turn({ rotation: { x: 15, y: 0, z: -45 } });
    expect(hear()).toBe("Turned to 15, 0, -45");

    turn({ zoom: 0.5 });
    expect(hear()).toBe("At a zoom of 0.5");
  });

  it("should be where a key that is held led to, once, and not each step on the way", () => {
    useDocumentStore.getState().select(["A"]);
    hear();

    for (let step = 0; step < 30; step++) {
      useDocumentStore.getState().change("Nudge", document => shiftTextDraws(document, ["A"], { x: 1, y: 0 }), "nudge");
      vi.advanceTimersByTime(30);
    }

    expect(useAnnounceStore.getState().said).toHaveLength(1);
    expect(hear()).toBe("Moved to 40, 20");
    expect(hear()).toBeNull();
  });

  it("should be how large it is once it is resized, and how many of several were changed", () => {
    useDocumentStore.getState().select(["A"]);
    useDocumentStore.getState().change("Resize", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "A" ? { ...textdraw, textSize: { x: 80, y: 64 } } : textdraw) }));
    expect(hear()).toBe("A selected, sprite. Resized to 80 × 64");

    useDocumentStore.getState().select(["A", "B"]);
    useDocumentStore.getState().change("Nudge", document => shiftTextDraws(document, ["A", "B"], { x: 0, y: 5 }));
    expect(hear()).toBe("2 TextDraws selected. 2 TextDraws moved");
  });

  describe("of groups", () => {
    beforeEach(() => {
      useDocumentStore.getState().select(["A", "B"]);
      hear();
    });

    it("should be that one was made, of how many, taken apart, or given another name", () => {
      groupSelection();
      expect(hear()).toBe("Group 1 made of 2 TextDraws");

      giveGroupName("Group 1", "Card");
      expect(hear()).toBe("Group 1 renamed to Card");

      ungroupSelection();
      expect(hear()).toBe("Card taken apart");

      useDocumentStore.getState().undo();
      expect(hear()).toContain("Card made of 2 TextDraws");
    });

    it("should be which one is selected, and that it is one of several", () => {
      groupSelection();
      hear();
      useDocumentStore.getState().select([]);
      hear();
      selectUnits([toGroupUnit("Group 1")]);
      expect(hear()).toBe("Group 1 selected, group of 2 TextDraws");

      selectInside();
      expect(hear()).toBe("2 TextDraws selected");

      selectUnits([toGroupUnit("Group 1"), toTextDrawUnit("C")]);
      expect(hear()).toBe("2 selected, 3 TextDraws in all");
    });

    it("should be that all of one was moved, by its name", () => {
      groupSelection();
      hear();
      useDocumentStore.getState().change("Nudge", document => shiftTextDraws(document, ["A", "B"], { x: 0, y: 5 }));
      expect(hear()).toBe("Group 1 moved");
    });
  });

  it("should be the place in the order and the scope that something has now, and otherwise what the step is called", () => {
    useDocumentStore.getState().select(["A"]);
    hear();
    useDocumentStore.getState().change("Bring to front", document => ({ ...document, textdraws: [...document.textdraws.slice(1), document.textdraws[0]!] }));
    expect(hear()).toBe("Now 1 of 3 from the front");

    useDocumentStore.getState().change("Make per-player", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "A" ? { ...textdraw, scope: EScope.PLAYER } : textdraw) }));
    expect(hear()).toBe("Now per-player");

    useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "A" ? { ...textdraw, color: 0xFF0000FF } : textdraw) }));
    expect(hear()).toBe("Done: change color");
  });

  it("should be how something was repeated in a grid once that is kept, and not each number that was asked for or how many came with it", () => {
    useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: [icon("slot", 0)] }), null, ["slot"]);
    hear();

    openGrid();
    askGrid({ columns: 3 });
    expect(hear()).toBeNull();

    askGrid({ rows: 1 });
    keepGrid();
    expect(hear()).toBe("Repeated in 3 columns and 1 row, 3 in all");

    useDocumentStore.getState().undo();
    expect(hear()).toBe("Undid repeat in a grid. 2 TextDraws deleted, 1 left");

    // What was done from the command menu is not told of when nothing came of it.
    useAnnounceStore.getState().finish("Repeat in a grid");
    openGrid();
    cancelGrid();
    expect(hear()).toBeNull();
  });

  it("should be what was added, deleted, renamed, and taken back or done again", () => {
    const { change, redo, undo } = useDocumentStore.getState();

    change("Add TextDraw", document => ({ ...document, textdraws: [...document.textdraws, icon("D", 300)] }), null, ["D"]);
    expect(hear()).toBe("D added, sprite");

    giveName("D", "Dot");
    expect(hear()).toBe("D renamed to Dot");

    change("Delete", document => ({ ...document, textdraws: document.textdraws.slice(0, 2) }));
    expect(hear()).toBe("2 TextDraws deleted, 2 left");

    undo();
    expect(hear()).toBe("Undid delete. 2 TextDraws added");

    redo();
    expect(hear()).toBe("Redid delete. 2 TextDraws deleted, 2 left");
  });

  it("should be the project that was opened, and not what it has that the other had not", () => {
    useDocumentStore.getState().open({ ...useDocumentStore.getState().history.present.state, name: "Speedometer", textdraws: [icon("Z", 1)] });

    expect(hear()).toBe("Speedometer opened, 1 TextDraw");
  });

  it("should be the project whose tab was gone to, and which of the tabs it is on, whatever the two have in common", () => {
    const { tabs } = useTabsStore.getState();

    useTabsStore.getState().arrange([...tabs, { ...tabs[0]!, id: "other", name: "Other" }]);
    useDocumentStore.getState().select(["A"]);
    useProjectStore.getState().open("other");

    expect(hear()).toBe(`${useDocumentStore.getState().history.present.state.name}, ${useDocumentStore.getState().history.present.state.textdraws.length} TextDraws, tab 2 of 2`);
  });

  it("should be what is hidden and locked", () => {
    useDocumentStore.getState().setHidden(["A"], true);
    expect(hear()).toBe("A hidden");

    useDocumentStore.getState().setHidden(["A"], false);
    useDocumentStore.getState().setLocked(["A", "B"], true);
    expect(hear()).toBe("A shown. 2 TextDraws locked");
  });

  it("should be what is newly wrong, and that nothing is anymore", () => {
    const issue = { code: EIssueCode.TEXT_TOO_LONG, message: "The text is too long.", severity: ESeverity.ERROR, textdrawId: "A" };

    useIssuesStore.getState().report([issue]);
    expect(hear()).toBe("Error: The text is too long.");

    useIssuesStore.getState().report([issue, { ...issue, textdrawId: "B" }, { ...issue, textdrawId: "C" }]);
    expect(hear()).toBe("2 new issues");

    useIssuesStore.getState().report([]);
    expect(hear()).toBe("No issues");
  });

  it("should be the guide that was made, moved, selected or deleted, by which way it runs and where it is", () => {
    addGuide(EAxis.Y, 100);
    expect(hear()).toBe("Horizontal guide at 100 added");

    addGuide(EAxis.X, 320);
    expect(hear()).toBe("Vertical guide at 320 added");

    changeGuide(readSelectedGuide()!.id, 330);
    expect(hear()).toBe("Vertical guide moved to 330");

    useGuideStore.getState().select(null);
    expect(hear()).toBe("Nothing selected");

    addGuide(EAxis.Y, 100);
    expect(hear()).toBe("Horizontal guide at 100 selected");

    useDocumentStore.getState().select(["A"]);
    expect(hear()).toBe("A selected, sprite");

    clearGuides();
    expect(hear()).toBe("2 guides deleted, 0 left");

    useDocumentStore.getState().undo();
    expect(hear()).toBe("Undid remove all guides. 2 guides added");

    useDocumentStore.getState().undo();
    expect(hear()).toBe("Undid move guide. Vertical guide moved to 320");
  });

  it("should wait for a drag to end", () => {
    useDocumentStore.getState().select(["A"]);
    hear();
    useDocumentStore.getState().beginGesture("Move");
    useDocumentStore.getState().updateGesture(document => shiftTextDraws(document, ["A"], { x: 5, y: 0 }));
    expect(hear()).toBeNull();

    useDocumentStore.getState().commitGesture();
    expect(hear()).toBe("Moved to 15, 20");
  });

  it("should leave to a field what is changed in it, to a list what is selected in it and to a choice what it sets, but not a step that is taken back", () => {
    document.body.innerHTML = "<input><div role='listbox' tabindex='0'><button role='option'></button></div>";
    document.querySelector<HTMLElement>("[role=listbox]")?.focus();
    useDocumentStore.getState().select(["A"]);
    expect(hear()).toBeNull();

    for (const says of ["input", "[role=option]"]) {
      document.querySelector<HTMLElement>(says)?.focus();
      useDocumentStore.getState().change("Move", document => shiftTextDraws(document, ["A"], { x: 5, y: 0 }));
      expect(hear()).toBeNull();
    }

    useDocumentStore.getState().undo();
    expect(hear()).toBe("Undid move. Moved to 15, 20");
  });

  it("should be a step that is taken back alone, and not the one before it as done", () => {
    useDocumentStore.getState().select(["A"]);
    useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, color: 0xFF0000FF })) }));
    expect(hear()).toBe("A selected, sprite. Done: change color");

    useDocumentStore.getState().undo();
    expect(hear()).toBe("Undid change color");
  });

  describe("of what was done from the command menu", () => {
    beforeEach(() => {
      useDocumentStore.getState().select(["A"]);
      hear();
    });

    it("should be the words of the menu where nothing in the document changed, once for as often as it is done", () => {
      useAnnounceStore.getState().finish("Grid: On");
      expect(hear()).toBe("Grid: On");
      expect(hear()).toBeNull();

      useAnnounceStore.getState().finish("Grid: On");
      expect(hear()).toBe("Grid: On");
    });

    it("should be what came of it where that tells more, and not both", () => {
      useDocumentStore.getState().change("Move", document => shiftTextDraws(document, ["A"], { x: 5, y: 0 }));
      useAnnounceStore.getState().finish("Position X: 15");
      expect(hear()).toBe("Moved to 15, 20");

      useDocumentStore.getState().undo();
      useAnnounceStore.getState().finish("Undo Move");
      expect(hear()).toBe("Undid move. Moved to 10, 20");

      useDocumentStore.getState().change("Change color", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "A" ? { ...textdraw, color: 0xFF0000FF } : textdraw) }));
      useAnnounceStore.getState().finish("Color: 0xFF0000FF");
      expect(hear()).toBe("Color: 0xFF0000FF");
    });

    it("should be told whatever has the focus by then, which says nothing of it", () => {
      document.body.innerHTML = "<input>";
      document.querySelector("input")?.focus();
      useDocumentStore.getState().change("Move", document => shiftTextDraws(document, ["A"], { x: 5, y: 0 }));
      useAnnounceStore.getState().finish("Position X: 15");

      expect(hear()).toBe("Moved to 15, 20");
    });
  });

  describe("of palettes", () => {
    const change = (make: (palette: IPalette) => IPalette | null): unknown => PALETTES_PART.get()?.changePalette("shop", make);
    const withGold = (gold: Partial<IPaletteColor>): (palette: IPalette) => IPalette => palette => ({ ...palette, colors: palette.colors.map(color => color.id === "gold" ? { ...color, ...gold } : color) });

    beforeEach(async () => {
      await PALETTES_PART.load();
      openPainted([{ id: "Title", ...GILDED }, { id: "Price", ...GILDED }]);
      hear();
    });

    it("should be what became of their colors, with how many follow, once and whatever has the focus", () => {
      document.body.innerHTML = "<input>";
      document.querySelector("input")?.focus();
      change(withGold({ color: 0xFF0000FF }));
      change(withGold({ color: 0xFF8000FF }));
      expect(hear()).toBe("gold changed, 2 follow it");

      change(withGold({ name: "amber" }));
      expect(hear()).toBe("gold renamed to amber");

      change(palette => withPaletteColor(palette, { id: "mint", name: "mint", color: 0x5FD3A1FF }));
      expect(hear()).toBe("mint added to Los Santos");

      change(palette => ({ ...palette, colors: palette.colors.filter(({ id }) => id !== "ink") }));
      expect(hear()).toBe("ink deleted");
    });

    it("should be what became of them, also of one the project does not use, and what an undo did in its own words", () => {
      PALETTES_PART.get()?.addPalette(makePalette("bank", { mint: 0x5FD3A1FF }, "Bank"));
      expect(hear()).toBe("Bank added");

      PALETTES_PART.get()?.changePalette("bank", palette => ({ ...palette, name: "Vault" }));
      expect(hear()).toBe("Bank renamed to Vault");

      PALETTES_PART.get()?.changePalette("bank", withGold({}));
      PALETTES_PART.get()?.changePalette("bank", () => null);
      expect(hear()).toBe("Vault deleted");

      useDocumentStore.getState().undo();
      expect(hear()).toBe("Undid delete vault");
    });

    it("should be one change of a palette of which much is another", () => {
      change(palette => ({ ...palette, colors: ["a", "b", "c", "d"].map(name => ({ id: name, name, color: 255 })) }));
      expect(hear()).toBe("Los Santos changed");
    });
  });

  it("should be nothing once the watching stops", () => {
    useDocumentStore.getState().select(["A"]);
    stop();

    expect(hear()).toBeNull();
  });
});
