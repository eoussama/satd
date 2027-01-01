import { createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { typed } from "../../test/typing.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { findCaret, placeField, readShownText, revealCaret } from "./caret.helper.ts";



/**
 * @description
 * Type a text at (100, 50) of a screen where a unit is a pixel, looked at from its corner at a zoom of 1 on a stage of 1000 by 800.
 * A, B and C are 21, 26 and 12 wide, and the lines are 36 apart.
 *
 * @param value - What its field holds
 * @param place - Where the caret is
 */
function type(value: string, place?: number): void {
  const text = typed(value, place);

  useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: "a", name: "a", text: text.text, position: { x: 100, y: 50 }, letterSize: { x: 1, y: 4 }, textSize: { x: 1280, y: 1280 }, shadow: 0 })));
  useTypingStore.getState().show(text);
}

describe("the caret on the stage", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
    useGameStore.setState({ data: TEST_FONT_DATA });

    if (useViewStore.getState().options.rulers) {
      useViewStore.getState().toggleOption(EViewOption.RULERS);
    }
  });

  it("should be nowhere while nothing is typed", () => {
    expect(findCaret()).toBeNull();
    expect(readShownText()).toBeNull();
    expect(() => revealCaret()).not.toThrow();
  });

  it("should be where it stands in the text, as the stage shows that", () => {
    type("A\nB");
    useViewStore.getState().panBy({ x: 10, y: 20 });

    expect(findCaret()).toMatchObject({ y: 50 + 36 + 20, width: 0, height: 36 });
  });

  it("should be worked out once for as long as nothing of it changes, whatever the caret does", () => {
    type("AB", 1);

    const shown = readShownText();

    useTypingStore.getState().show(typed("AB", 0, 2, { isLit: false }));
    expect(readShownText()).toBe(shown);

    useTypingStore.getState().show(typed("ABC"));
    expect(readShownText()).not.toBe(shown);
  });

  it("should leave the canvas as it is while it is in view", () => {
    type("AB");

    const { camera } = useViewStore.getState();

    revealCaret();

    expect(useViewStore.getState().camera).toBe(camera);
  });

  it("should be brought in by as little as shows it, a little off the edge", () => {
    type("AB", 0);
    useViewStore.getState().panBy({ x: -300, y: 0 });
    revealCaret();
    expect(findCaret()).toMatchObject({ x: 24, y: 50 });

    useViewStore.getState().panBy({ x: 2000, y: 2000 });
    revealCaret();
    expect(findCaret()).toMatchObject({ x: 1000 - 24, y: 800 - 24 - 36 });
  });

  it("should be brought in over the keyboard of a tablet, which takes the lower part of what is seen", () => {
    vi.stubGlobal("visualViewport", Object.assign(new EventTarget(), { offsetTop: 0, height: 400 }));
    type("AB", 0);
    useViewStore.getState().panBy({ x: 0, y: 500 });
    revealCaret();
    vi.unstubAllGlobals();

    expect(findCaret()?.y).toBe(400 - 24 - 36);
  });

  it("should have the field stand on it, and never off the stage, which a browser would scroll to", () => {
    const field = document.createElement("textarea");

    field.value = "A\nB";
    field.setSelectionRange(3, 3);
    type("A\nB");
    placeField(field);
    expect([field.style.top, field.style.height]).toEqual(["86px", "36px"]);

    useViewStore.getState().panBy({ x: 5000, y: -5000 });
    placeField(field);
    expect([field.style.left, field.style.top]).toEqual(["999px", "0px"]);
  });
});
