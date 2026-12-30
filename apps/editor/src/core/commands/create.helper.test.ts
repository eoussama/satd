import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { EScope, validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { addNewTextDraw, beginTextDraw } from "./create.helper.ts";



/**
 * @description
 * Read the TextDraws the store's document has
 *
 * @returns The TextDraws, in the order of the document
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

describe("adding a TextDraw of a kind", () => {
  it("should add one of the kind after the ones the document has, under a name of its own", () => {
    addNewTextDraw(ETextDrawKind.TEXT);
    addNewTextDraw(ETextDrawKind.SPRITE);

    expect(textdraws().map(getTextDrawKind)).toEqual([ETextDrawKind.TEXT, ETextDrawKind.SPRITE]);
    expect(textdraws().map(textdraw => textdraw.name)).toEqual(["TextDraw1", "TextDraw2"]);
  });

  it("should add it to the group that was gone into, over what is in there", () => {
    editNest({ Card: ["a", { Icon: ["b"] }] }, "c");
    useDocumentStore.getState().select(["b"]);
    addNewTextDraw(ETextDrawKind.TEXT);

    expect(toNest()).toEqual([{ Card: ["a", { Icon: ["b", "TextDraw1"] }] }, "c"]);
  });

  it("should make it for whom the settings have new TextDraws made for", () => {
    addNewTextDraw(ETextDrawKind.TEXT);
    useSettingsStore.getState().setEditor({ scope: EScope.PLAYER });
    addNewTextDraw(ETextDrawKind.BOX);

    expect(textdraws().map(textdraw => textdraw.scope)).toEqual([EScope.GLOBAL, EScope.PLAYER]);
  });

  it("should add nothing the game would refuse, of any kind", () => {
    Object.values(ETextDrawKind).forEach(kind => addNewTextDraw(kind));

    expect(validateDocument(useDocumentStore.getState().history.present.state)).toEqual([]);
  });

  it("should put a tool down that is taken up to draw", () => {
    useToolStore.getState().take(ETextDrawKind.BOX);
    addNewTextDraw(ETextDrawKind.SPRITE);

    expect(useToolStore.getState().tool).toBeNull();
  });

  it("should select what it added, in place of what was selected", () => {
    addNewTextDraw(ETextDrawKind.BOX);
    addNewTextDraw(ETextDrawKind.PREVIEW);

    expect(useDocumentStore.getState().selection).toEqual([textdraws()[1]?.id]);
  });

  it("should be one step named after the kind, which one undo takes back", () => {
    addNewTextDraw(ETextDrawKind.PREVIEW);

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Add model preview");
    expect(useDocumentStore.getState().history.past).toHaveLength(1);

    useDocumentStore.getState().undo();

    expect(textdraws()).toEqual([]);
    expect(useDocumentStore.getState().selection).toEqual([]);
  });

  it("should put it in the middle of the game's screen while the stage has not been measured", () => {
    addNewTextDraw(ETextDrawKind.SPRITE);

    expect(textdraws()[0]?.position).toEqual({ x: 288, y: 192 });
  });

  it("should put it in the middle of what the camera shows", () => {
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 820, height: 620 });
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 1000, y: 2000, zoom: 2 } });
    addNewTextDraw(ETextDrawKind.BOX);

    const [box] = textdraws();
    const bounds = getTextDrawBounds(box!, readScreenLayout());

    // The rulers leave 800 by 600 of the stage, whose middle shows (1210, 2160) of a world where a unit is a pixel.
    expect(bounds.x + bounds.width / 2).toBe(1210);
    expect(Math.abs(bounds.y + bounds.height / 2 - 2160)).toBeLessThanOrEqual(0.5);
  });

  it("should put it where the menu of the canvas was opened", () => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 100, y: 0, zoom: 2 } });
    useToolStore.getState().openMenu({ x: 200, y: 300 });
    addNewTextDraw(ETextDrawKind.SPRITE);

    expect(textdraws()[0]?.position).toEqual({ x: 168, y: 118 });
  });

  it("should not put it right on the last one, whatever kind that is", () => {
    for (const kind of [ETextDrawKind.SPRITE, ETextDrawKind.SPRITE, ETextDrawKind.PREVIEW, ETextDrawKind.BOX]) {
      addNewTextDraw(kind);
    }

    expect(textdraws().slice(0, 3).map(textdraw => textdraw.position)).toEqual([{ x: 288, y: 192 }, { x: 296, y: 200 }, { x: 304, y: 208 }]);

    const layout = readScreenLayout();
    const middles = textdraws().map((textdraw) => {
      const { x, y, width, height } = getTextDrawBounds(textdraw, layout);

      return `${Math.round((x + width / 2) / 6)} ${Math.round((y + height / 2) / 6)}`;
    });

    expect(new Set(middles).size).toBe(4);
  });
});

describe("beginning a TextDraw of a kind", () => {
  it("should take up the tool that draws it, with the keys on the canvas, and add nothing yet", () => {
    document.body.innerHTML = "<div data-slot=\"canvas\" tabindex=\"0\"></div>";
    beginTextDraw(ETextDrawKind.BOX);

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    expect(document.activeElement).toBe(document.querySelector("[data-slot=canvas]"));
    expect(textdraws()).toEqual([]);

    document.body.innerHTML = "";
  });

  it("should turn the hand off, whose drag draws nothing", () => {
    useViewStore.getState().toggleHand();
    beginTextDraw(ETextDrawKind.TEXT);

    expect(useViewStore.getState().hand).toBe(false);
  });

  it("should put one at once where the menu of the canvas was opened", () => {
    useToolStore.getState().openMenu({ x: 200, y: 300 });
    beginTextDraw(ETextDrawKind.SPRITE);

    expect(textdraws().map(getTextDrawKind)).toEqual([ETextDrawKind.SPRITE]);
    expect(useToolStore.getState().tool).toBeNull();
  });

  it("should open what a sprite or a model is picked in once it is asked for again, and keep the tool of a kind nothing is picked for", () => {
    beginTextDraw(ETextDrawKind.SPRITE);
    expect(useToolStore.getState().picker).toBeNull();

    beginTextDraw(ETextDrawKind.SPRITE);
    expect(useToolStore.getState()).toMatchObject({ tool: ETextDrawKind.SPRITE, picker: ETextDrawKind.SPRITE });

    beginTextDraw(ETextDrawKind.BOX);
    beginTextDraw(ETextDrawKind.BOX);
    expect(useToolStore.getState()).toMatchObject({ tool: ETextDrawKind.BOX, picker: null });
  });
});
