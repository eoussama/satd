import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { addNewTextDraw } from "./create.helper.ts";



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

  it("should make it for whom the settings have new TextDraws made for", () => {
    addNewTextDraw(ETextDrawKind.TEXT);
    useSettingsStore.getState().setEditor({ scope: EScope.PLAYER });
    addNewTextDraw(ETextDrawKind.BOX);

    expect(textdraws().map(textdraw => textdraw.scope)).toEqual([EScope.GLOBAL, EScope.PLAYER]);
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
