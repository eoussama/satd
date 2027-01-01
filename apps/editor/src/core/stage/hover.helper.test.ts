import type { ITextDraw } from "@satd/model";

import { createTextDraw, EFont } from "@satd/model";
import { EHandle } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { TYPING_PART } from "../consts/part.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { toTextAim } from "../typing/aim.helper.ts";
import { typeOn } from "../typing/open.helper.ts";
import { trackHover } from "./hover.helper.ts";



/**
 * @description
 * Add a sprite to the document, whose rectangle is its position and its text size
 *
 * @param id - The id of the sprite
 * @param x - Its left, in canvas units
 * @param y - Its top, in canvas units
 * @returns The sprite
 */
function add(id: string, x: number, y: number): ITextDraw {
  const sprite = createTextDraw({ id, name: id, font: EFont.SPRITE, position: { x, y }, textSize: { x: 100, y: 100 } });

  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, sprite));

  return sprite;
}

describe("the hover of the canvas", () => {
  let stop: () => void;

  // A screen of 640 by 448 at a zoom of 1 from the corner of the stage: a canvas unit is a pixel of the stage.
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 } });
    useViewStore.getState().toggleOption(EViewOption.RULERS);
    add("a", 100, 100);
    add("b", 300, 100);
    stop = trackHover();
  });

  afterEach(() => stop());

  it("should tell of the TextDraw the pointer is over, and of none where there is none", () => {
    useCursorStore.getState().move({ x: 150, y: 150 });

    expect(useHoverStore.getState().id).toBe("a");

    useCursorStore.getState().move({ x: 350, y: 150 });

    expect(useHoverStore.getState().id).toBe("b");

    useCursorStore.getState().move({ x: 250, y: 150 });

    expect(useHoverStore.getState().id).toBeNull();
  });

  it("should tell of none while a tool is taken up that draws over it, and of it again once it is put down", () => {
    useCursorStore.getState().move({ x: 150, y: 150 });
    useToolStore.getState().take(ETextDrawKind.BOX);

    expect(useHoverStore.getState().id).toBeNull();

    useToolStore.getState().take(null);

    expect(useHoverStore.getState().id).toBe("a");
  });

  it("should tell of none over a text that is typed there, whatever lies over it, and of what is there once that is done", async () => {
    const canvas = document.body.appendChild(document.createElement("main"));
    const text = createTextDraw({ id: "text", name: "text", text: "Item", position: { x: 100, y: 300 } });

    canvas.dataset.slot = "canvas";
    canvas.tabIndex = 0;
    await TYPING_PART.load();
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, text));
    useCursorStore.getState().move({ x: 105, y: 305 });

    expect(useHoverStore.getState().id).toBe("text");

    useDocumentStore.getState().select(["text"]);
    typeOn(toTextAim(text));

    expect(useHoverStore.getState().id).toBeNull();

    useCursorStore.getState().move({ x: 150, y: 150 });

    expect(useHoverStore.getState().id).toBe("a");

    useCursorStore.getState().move({ x: 105, y: 305 });
    canvas.focus();

    expect(useHoverStore.getState().id).toBe("text");

    canvas.remove();
  });

  it("should give a TextDraw a few pixels of slack around its rectangle", () => {
    useCursorStore.getState().move({ x: 97, y: 150 });

    expect(useHoverStore.getState().id).toBe("a");

    useCursorStore.getState().move({ x: 96, y: 150 });

    expect(useHoverStore.getState().id).toBeNull();
  });

  it("should follow the camera under a pointer that has not moved", () => {
    useCursorStore.getState().move({ x: 150, y: 150 });
    useViewStore.getState().panBy({ x: -200, y: 0 });

    expect(useHoverStore.getState().id).toBe("b");
  });

  it("should follow the document under a pointer that has not moved", () => {
    useCursorStore.getState().move({ x: 250, y: 150 });
    add("c", 220, 100);

    expect(useHoverStore.getState().id).toBe("c");

    useDocumentStore.getState().undo();

    expect(useHoverStore.getState().id).toBeNull();
  });

  it("should not find a TextDraw that is hidden or locked", () => {
    useCursorStore.getState().move({ x: 150, y: 150 });
    useDocumentStore.getState().setHidden(["a"], true);

    expect(useHoverStore.getState().id).toBeNull();

    useDocumentStore.getState().setHidden(["a"], false);

    expect(useHoverStore.getState().id).toBe("a");

    useDocumentStore.getState().setLocked(["a"], true);

    expect(useHoverStore.getState().id).toBeNull();
  });

  it("should find nothing under a ruler, which covers the canvas there", () => {
    useViewStore.getState().toggleOption(EViewOption.RULERS);
    useViewStore.getState().panBy({ x: -95, y: 0 });
    useCursorStore.getState().move({ x: 10, y: 150 });

    expect(useHoverStore.getState().id).toBeNull();

    useViewStore.getState().toggleOption(EViewOption.RULERS);

    expect(useHoverStore.getState().id).toBe("a");
  });

  it("should find nothing while a drag goes on, and what is under the pointer again once it is over", () => {
    useCursorStore.getState().move({ x: 150, y: 150 });
    useToolStore.getState().show({ kind: EDragKind.MOVE, marquee: null, guides: null, readout: "" });

    expect(useHoverStore.getState().id).toBeNull();

    useCursorStore.getState().move({ x: 350, y: 150 });

    expect(useHoverStore.getState().id).toBeNull();

    useToolStore.getState().show(null);

    expect(useHoverStore.getState().id).toBe("b");
  });

  it("should find nothing under a pointer on a handle, which is what a press would take", () => {
    useToolStore.getState().point("ew-resize", EHandle.LEFT);
    useCursorStore.getState().move({ x: 101, y: 150 });

    expect(useHoverStore.getState().id).toBeNull();
  });

  it("should tell that the pointer is over nothing once it leaves the stage", () => {
    useCursorStore.getState().move({ x: 150, y: 150 });
    useCursorStore.getState().move(null);

    expect(useHoverStore.getState().id).toBeNull();
  });

  it("should leave the store to the list of layers while the pointer is off the stage", () => {
    useHoverStore.getState().hover("b");
    useDocumentStore.getState().setHidden(["a"], true);
    useViewStore.getState().panBy({ x: 10, y: 0 });

    expect(useHoverStore.getState().id).toBe("b");
  });

  it("should stop telling once it is stopped", () => {
    stop();
    useCursorStore.getState().move({ x: 150, y: 150 });

    expect(useHoverStore.getState().id).toBeNull();
  });
});
