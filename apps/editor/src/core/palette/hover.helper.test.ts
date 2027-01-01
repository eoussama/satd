import type { IPalette } from "@satd/model";

import { canUndo } from "@satd/history";
import { createDocument, withNamedColor } from "@satd/model";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { follow, GILDED, keepPalettes, makePalette, openPainted, regild, SHOP } from "../../test/palettes.ts";
import { PALETTES_PART } from "../consts/part.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { toPrefab, toPrefabProject } from "../prefab/library.helper.ts";
import { hashContent } from "../project/content.helper.ts";
import { createProject, parseProject, serializeProject } from "../project/project.helper.ts";
import { snapshotProject } from "../project/snapshot.helper.ts";
import { readWork } from "../tabs/work.helper.ts";
import { changePalette } from "./change.helper.ts";
import { followPalettes } from "./follow.helper.ts";
import { changeHover, endHover, followHover, settleHover, settleKeptHover, settleOpenHover, showHover, toHoverFollowing } from "./hover.helper.ts";
import { markWritten } from "./settle.helper.ts";
import { describeUse } from "./use.helper.ts";
import { watchPalettes } from "./watch.helper.ts";



const GOLD = 0xF2C14EFF;
const LIME = 0x00FF00FF;

let stop: () => void = () => {};

/**
 * @description
 * Read the hover color, what it follows, and the palettes the document has
 *
 * @returns The three
 */
function read(): readonly [color: number, named: unknown, palettes: ReadonlyArray<string>] {
  const { hoverColor, hoverNamed } = useViewStore.getState();

  return [hoverColor, hoverNamed, useDocumentStore.getState().history.present.state.palettes.map(({ name }) => name)];
}

/**
 * @description
 * Give the gold another color, wherever it is used
 *
 * @param color - The color
 * @returns Whether it was given one
 */
const paint = (color: number): boolean => changePalette("shop", () => regild(color));

describe("the hover color and the palettes", () => {
  beforeAll(async () => {
    await PALETTES_PART.load();
  });

  beforeEach(() => {
    localStorage.clear();
    usePaletteStore.setState({ palettes: [] });
    keepPalettes(SHOP);
    openPainted([{ id: "Title" }], []);
    useViewStore.getState().setHoverColor(DEFAULT_HOVER_COLOR);
    stop = watchPalettes();
  });

  afterEach(() => stop());

  it("should follow a color, whose palette the document has from then on, and be no step of the history", () => {
    followHover(follow("gold"));

    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
    expect(canUndo(useDocumentStore.getState().history)).toBe(false);
  });

  it("should change as the palette does, and go back with an undo", () => {
    followHover(follow("gold", 0x80));
    paint(LIME);
    expect(read()[0]).toBe(0x00FF0080);

    useDocumentStore.getState().undo();
    expect(read()).toEqual([0xF2C14E80, follow("gold", 0x80), ["Los Santos"]]);
  });

  it("should go along with a color that is dragged", () => {
    followHover(follow("gold"));

    const drag = PALETTES_PART.get()?.dragPalette("shop", "Change gold");

    drag?.move(() => regild(LIME));
    expect(read()[0]).toBe(LIME);
    drag?.end(false);
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
  });

  it("should have its palette in the document after an undo to where that was not there", () => {
    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "Bank" }));
    followHover(follow("gold"));
    useDocumentStore.getState().undo();

    expect(useDocumentStore.getState().history.present.state.name).toBe("Weapon shop");
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
  });

  it("should stay as it is and be free once the color it follows is gone", () => {
    followHover(follow("gold"));
    changePalette("shop", palette => ({ ...palette, colors: palette.colors.slice(1) }));
    expect(read().slice(0, 2)).toEqual([GOLD, null]);

    followHover(follow("ink"));
    changePalette("shop", () => null);
    expect(read()).toEqual([0x10141FFF, null, []]);
  });

  it("should be free once its palette is taken out of the text, which is not brought back by it, and follow again once the text has that again", () => {
    const type = (...palettes: ReadonlyArray<IPalette>): void => useDocumentStore.getState().change("Edit as text", (document) => {
      const next = { ...document, palettes };

      markWritten(next);

      return next;
    });

    followHover(follow("gold"));
    type();
    expect(read()).toEqual([GOLD, null, []]);

    // Whatever else is done to the palettes of the browser, it stays out.
    changePalette("other", () => null);
    keepPalettes(makePalette("bank", { mint: 1 }, "Bank"));
    expect(read()).toEqual([GOLD, null, []]);
    type(SHOP);
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);

    type();
    useDocumentStore.getState().undo();
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
    useDocumentStore.getState().redo();
    expect(read()).toEqual([GOLD, null, []]);

    // Picked again, it is there again.
    followHover(follow("gold"));
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
  });

  it("should leave a text its palette was taken out of without it, whichever way an undo or a redo comes there", () => {
    const type = (name: string, ...palettes: ReadonlyArray<IPalette>): void => useDocumentStore.getState().change("Edit as text", (document) => {
      const next = { ...document, name, palettes };

      markWritten(next);

      return next;
    });
    const { undo } = useDocumentStore.getState();
    const without = [GOLD, null, []];
    const withIt = [GOLD, follow("gold"), ["Los Santos"]];

    followHover(follow("gold"));
    type("Cut");
    type("Cut, and on");
    type("Pasted", SHOP);
    expect(read()).toEqual(withIt);

    undo();
    expect(read()).toEqual(without);
    undo();
    expect(read()).toEqual(without);
    undo();
    expect(read()).toEqual(withIt);
    useDocumentStore.getState().redo();
    expect(read()).toEqual(without);
  });

  it("should not bring a palette back to the text that is taken out of it after the line of the color it follows was", () => {
    const type = (...palettes: ReadonlyArray<IPalette>): void => useDocumentStore.getState().change("Edit as text", (document) => {
      const next = { ...document, palettes };

      markWritten(next);

      return next;
    });

    followHover(follow("gold"));
    type({ ...SHOP, colors: SHOP.colors.filter(({ id }) => id !== "gold") });
    expect(read()).toEqual([GOLD, null, ["Los Santos"]]);
    type();
    expect(read()).toEqual([GOLD, null, []]);
    type(SHOP);
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
  });

  it("should have its palette in a document that was typed before it followed anything, and is gone back to", () => {
    const type = (name: string): void => useDocumentStore.getState().change("Edit as text", (document) => {
      const next = { ...document, name };

      markWritten(next);

      return next;
    });

    type("A");
    type("B");
    followHover(follow("gold"));
    useDocumentStore.getState().undo();

    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
  });

  it("should follow again what an undo brings back, unless it is another color by then", () => {
    followHover(follow("gold", 0x80));
    changePalette("shop", () => null);
    expect(read()).toEqual([0xF2C14E80, null, []]);

    useDocumentStore.getState().undo();
    expect(read()).toEqual([0xF2C14E80, follow("gold", 0x80), ["Los Santos"]]);

    useDocumentStore.getState().redo();
    expect(read()[1]).toBeNull();
    changeHover(LIME);
    changeHover(0xF2C14E80);
    useDocumentStore.getState().undo();
    expect(read()).toEqual([0xF2C14E80, null, ["Los Santos"]]);
  });

  it("should follow again in a project that was not on as its color went and came back, and in no other that has the same number", () => {
    const [other, { id }] = ["other", useProjectStore.getState()];

    followHover(follow("gold"));
    expect(settleOpenHover(other, { hoverColor: GOLD, hoverNamed: follow("gold") }, [])).toEqual({ hoverColor: GOLD, hoverNamed: null });

    followHover(null);
    paint(LIME);
    paint(GOLD);
    expect(read()).toEqual([GOLD, null, []]);

    useProjectStore.setState({ id: other });
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
    useProjectStore.setState({ id });
  });

  it("should count as a use of its palette, which stays as the last TextDraw lets go of it", () => {
    openPainted([{ id: "Title", ...GILDED }]);
    followHover(follow("gold"));
    expect(describeUse(useDocumentStore.getState().history.present.state, follow("gold"))).toBe("Used 2 times here");

    useDocumentStore.getState().change("Let go", document => ({ ...document, textdraws: document.textdraws.map(textdraw => withNamedColor(textdraw, "color", undefined)) }));
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);
  });

  it("should have its palette go with it, unless something else follows that, or the browser does not have it", () => {
    followHover(follow("gold"));
    changeHover(LIME);
    expect(read()).toEqual([LIME, null, []]);

    openPainted([{ id: "Title", ...GILDED }]);
    followHover(follow("gold"));
    followHover(null);
    expect(read()).toEqual([GOLD, null, ["Los Santos"]]);

    openPainted([{ id: "Title" }], [SHOP]);
    usePaletteStore.getState().put("shop", null);
    followHover(follow("gold"));
    followHover(null);
    expect(read()).toEqual([GOLD, null, ["Los Santos"]]);
  });

  it("should go from one palette to another", () => {
    keepPalettes(makePalette("bank", { mint: 0x5FD3A1FF }, "Bank"));
    followHover(follow("gold"));
    followHover({ palette: "bank", color: "mint" });
    expect(read()).toEqual([0x5FD3A1FF, { palette: "bank", color: "mint" }, ["Bank"]]);
  });

  it("should keep to its color with an alpha of its own, and let go of it with any other number", () => {
    followHover(follow("gold"));
    changeHover(0xF2C14E40);
    expect(read()).toEqual([0xF2C14E40, follow("gold", 0x40), ["Los Santos"]]);
    changeHover(0xF2C14F40);
    expect(read()).toEqual([0xF2C14F40, null, []]);
  });

  it("should leave the document alone while it is dragged, and be as before where that is given up", () => {
    followHover(follow("gold"));

    const before = useViewStore.getState();

    showHover(LIME, before);
    expect(read()).toEqual([LIME, null, ["Los Santos"]]);
    showHover(0xF2C14E10, before);
    expect(read()[1]).toEqual(follow("gold", 0x10));
    endHover(before, false);
    expect(read()).toEqual([GOLD, follow("gold"), ["Los Santos"]]);

    showHover(LIME, before);
    endHover(before, true);
    expect(read()).toEqual([LIME, null, []]);
  });

  it("should follow a color that is only just made, for the field it is changed in", () => {
    const { followNew, named } = toHoverFollowing(null);

    expect(named).toBeNull();
    followNew({ palette: "bank", color: "mint" }, () => keepPalettes(makePalette("bank", { mint: 0x5FD3A1FF }, "Bank")));
    expect(read()).toEqual([0x5FD3A1FF, { palette: "bank", color: "mint" }, ["Bank"]]);
  });

  it("should be kept with the project, whose file says it only where there is something to say", () => {
    const [plain, hash] = [serializeProject(snapshotProject()), hashContent(snapshotProject())];

    expect(plain).not.toContain("hoverNamed");
    expect(plain).not.toContain("palettes");

    followHover(follow("gold"));

    const text = serializeProject(snapshotProject());
    const [, project] = parseProject(text);

    expect(project?.editor).toMatchObject({ hoverColor: GOLD, hoverNamed: follow("gold") });
    expect(hashContent(snapshotProject())).not.toBe(hash);
    expect(readWork().view.hoverNamed).toEqual(follow("gold"));

    changeHover(DEFAULT_HOVER_COLOR);
    expect(serializeProject(snapshotProject())).toBe(plain);
    expect(hashContent(snapshotProject())).toBe(hash);
  });

  it("should not be said to follow what comes to another color, or to none, in what is read", () => {
    const document = createDocument({ name: "Shop", palettes: [SHOP] });
    const read = (editor: object): unknown => parseProject(JSON.stringify({ ...createProject(document), editor }))[1]?.editor.hoverNamed;

    expect(read({ hoverColor: GOLD, hoverNamed: follow("gold") })).toEqual(follow("gold"));
    expect(read({ hoverColor: LIME, hoverNamed: follow("gold") })).toBeUndefined();
    expect(read({ hoverNamed: follow("gold") })).toBeUndefined();
    expect(read({ hoverColor: GOLD, hoverNamed: { palette: "gone", color: "gold" } })).toBeUndefined();
    expect(read({ hoverColor: GOLD, hoverNamed: "gold" })).toBeUndefined();
  });

  it("should be kept with a prefab as with any project", () => {
    const document = createDocument({ name: "Button", palettes: [SHOP] });
    const project = createProject(document, { hoverColor: GOLD, hoverNamed: follow("gold"), prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });
    const prefab = toPrefab("button", project);

    expect(prefab).toMatchObject({ hoverColor: GOLD, hoverNamed: follow("gold") });
    expect(prefab === null ? null : toPrefabProject(prefab)).toEqual(project);
  });

  it("should go along in a project that is not on, and in one that only the browser has", () => {
    const document = createDocument({ name: "Shop", palettes: [SHOP] });
    const next = followPalettes(document, [{ before: SHOP, after: regild(LIME), index: 0 }], follow("gold"));

    expect(next.palettes).toEqual([regild(LIME)]);
    expect(settleHover({ hoverColor: GOLD, hoverNamed: follow("gold") }, next.palettes)).toEqual({ hoverColor: LIME, hoverNamed: follow("gold") });

    const { editor } = createProject(document, { hoverColor: GOLD, hoverNamed: follow("gold") });

    expect(settleKeptHover(editor, next.palettes)).toEqual({ ...editor, hoverColor: LIME });
    expect(settleKeptHover(editor, [])).not.toHaveProperty("hoverNamed");
    expect(settleKeptHover(createProject(document).editor, [])).toEqual(createProject(document).editor);
  });
});
