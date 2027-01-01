import type { ITextPress, ITypingField } from "../types/typing.type.ts";

import { createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { TEST_FONT_DATA } from "../../test/fonts.ts";
import { typed } from "../../test/typing.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { createTextPress } from "./press.helper.ts";



const TEXT = "ABC ~r~AB\nC";

let canvas: HTMLElement;
let presses: ITextPress;
let field: ITypingField;

/**
 * @description
 * Make what the pointer does at a place of the stage
 *
 * @param type - What it does, such as "pointerdown"
 * @param x - Where, across
 * @param y - Where, down
 * @param init - What else there is to it: when it is, and what is held
 * @returns The event
 */
function make(type: string, x: number, y: number, init: PointerEventInit & { readonly time?: number } = {}): PointerEvent {
  const event = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, ...init });

  // What the test environment leaves out of an event is put back.
  for (const [name, value] of Object.entries({ clientX: x, clientY: y, timeStamp: init.time ?? 0 })) {
    Object.defineProperty(event, name, { value });
  }

  return event;
}

/**
 * @description
 * Press the text somewhere and let go of it there
 *
 * @param x - Where, across
 * @param y - Where, down
 * @param init - When it is, and what is held
 * @returns What is selected then, and whether the caret is at its start
 */
function click(x: number, y: number, init: Parameters<typeof make>[3] = {}): ReadonlyArray<unknown> {
  presses.press(make("pointerdown", x, y, init), { x, y });
  canvas.dispatchEvent(make("pointerup", x, y, init));

  const { typed: text } = useTypingStore.getState();

  return [text?.start, text?.end, text?.isBackward];
}

// The text is at (100, 50) of a stage that shows the screen from its corner at a zoom of 1. It is the outline view, where each letter is 19 wide here, and the lines are 36 apart.
describe("the pointer in a text that is typed", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
    useGameStore.setState({ data: TEST_FONT_DATA });

    if (useViewStore.getState().options.rulers) {
      useViewStore.getState().toggleOption(EViewOption.RULERS);
    }

    const text = createTextDraw({ id: "a", name: "a", text: typed(TEXT).text, position: { x: 100, y: 50 }, letterSize: { x: 1, y: 4 }, textSize: { x: 1280, y: 1280 }, shadow: 0 });

    useDocumentStore.getState().change("Add", document => addTextDraw(document, text));
    useTypingStore.getState().show(typed(TEXT, 0, 13));

    canvas = document.body.appendChild(document.createElement("main"));
    canvas.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 800);
    canvas.setPointerCapture = vi.fn();
    field = {
      refresh: vi.fn(),
      readText: () => typed(TEXT).text,
      take: vi.fn(),
      select: (start, end, isBackward = false) => useTypingStore.getState().show(typed(TEXT, start, end, { isBackward })),
      lend: vi.fn(),
      put: vi.fn(),
      dispose: vi.fn(),
    };
    presses = createTextPress(field, canvas);
  });

  afterEach(() => {
    presses.dispose();
    canvas.remove();
  });

  it("should be over it on its letters and right beside them, and nowhere else", () => {
    expect([[120, 60], [99, 60], [110, 110], [300, 60], [120, 30], [120, 200]].map(([x = 0, y = 0]) => presses.isOver({ x, y }))).toEqual([true, true, true, false, false, false]);

    useTypingStore.getState().show(null);
    expect(presses.isOver({ x: 120, y: 60 })).toBe(false);
  });

  it("should be over the room its lines wrap in where that is framed, and not where it is the words of what is ready-made, which is framed as one", () => {
    const beside = { x: 380, y: 60 };

    useDocumentStore.getState().change("Edit", document => ({
      ...document,
      groups: [{ id: "g", name: "g", group: null }],
      textdraws: document.textdraws.map(textdraw => ({ ...textdraw, group: "g", textSize: { x: 400, y: 1280 } })),
    }));
    useDocumentStore.getState().select(["a"]);
    expect(presses.isOver(beside)).toBe(true);

    useDocumentStore.getState().select([], ["g"]);
    expect([beside, { x: 120, y: 60 }].map(presses.isOver)).toEqual([false, true]);
  });

  it("should be for something else under a ruler and beside the text", () => {
    expect(presses.press(make("pointerdown", 300, 60), { x: 300, y: 60 })).toBe(false);

    useViewStore.getState().toggleOption(EViewOption.RULERS);
    useViewStore.getState().panBy({ x: -95, y: 0 });
    expect(presses.press(make("pointerdown", 10, 60), { x: 10, y: 60 })).toBe(false);
  });

  it("should put the caret at the nearest place", () => {
    expect(click(104, 60)).toEqual([0, 0, false]);
    expect(click(118, 60, { time: 2000 })).toEqual([1, 1, false]);
    expect(click(104, 95, { time: 4000 })).toEqual([12, 12, false]);
  });

  it("should take the word it is on with two clicks, all of it with three, and begin anew with the next", () => {
    expect(click(155, 60, { time: 0 })).toEqual([3, 3, false]);
    expect(click(155, 60, { time: 200 })).toEqual([0, 3, false]);
    expect(click(155, 60, { time: 400 })).toEqual([0, 13, false]);
    expect(click(155, 60, { time: 600 })).toEqual([3, 3, false]);
  });

  it("should take two clicks for two where they are far apart, or long after one another", () => {
    expect(click(104, 60, { time: 0 })).toEqual([0, 0, false]);
    expect(click(140, 60, { time: 200 })).toEqual([2, 2, false]);
    expect(click(140, 60, { time: 900 })).toEqual([2, 2, false]);
  });

  it("should select what it is dragged over, either way, by words after two clicks", () => {
    const drag = (from: number, to: number, time: number): ReadonlyArray<unknown> => {
      presses.press(make("pointerdown", from, 60, { time }), { x: from, y: 60 });
      canvas.dispatchEvent(make("pointermove", to, 60));
      canvas.dispatchEvent(make("pointerup", to, 60));

      const { typed: text } = useTypingStore.getState();

      return [text?.start, text?.end, text?.isBackward];
    };

    expect(drag(101, 140, 0)).toEqual([0, 2, false]);
    expect(drag(140, 101, 2000)).toEqual([0, 2, true]);

    click(110, 60, { time: 4000 });
    expect(drag(110, 180, 4200)).toEqual([0, 9, false]);
  });

  it("should be selecting until it is let go of", () => {
    presses.press(make("pointerdown", 101, 60), { x: 101, y: 60 });
    expect(presses.isSelecting()).toBe(true);

    canvas.dispatchEvent(make("pointerup", 140, 60));
    expect(presses.isSelecting()).toBe(false);
  });

  it("should go on with Shift from where the selecting began", () => {
    click(122, 60);
    expect(click(158, 60, { time: 2000, shiftKey: true })).toEqual([1, 3, false]);
    expect(click(101, 60, { time: 4000, shiftKey: true })).toEqual([0, 1, true]);
    expect(click(158, 60, { time: 6000, shiftKey: true })).toEqual([1, 3, false]);
  });

  it("should let go of a press as a second finger goes down", () => {
    presses.press(make("pointerdown", 101, 60), { x: 101, y: 60 });
    presses.release();
    canvas.dispatchEvent(make("pointermove", 150, 60));

    expect(useTypingStore.getState().typed?.end).toBe(0);
  });

  it("should leave the focus where it is as the text is pressed and as the canvas is moved, and give it to what else is", () => {
    const send = (x: number, button: number): boolean => canvas.dispatchEvent(make("mousedown", x, 60, { button }));

    expect([send(120, 0), send(300, 0), send(300, 1)]).toEqual([false, true, false]);

    useViewStore.setState({ hand: true });
    expect(send(300, 0)).toBe(false);
  });

  it("should have the field lie under a right click in the text", () => {
    canvas.dispatchEvent(make("pointerdown", 120, 60, { button: 2 }));
    expect(field.lend).toHaveBeenCalledExactlyOnceWith({ x: 120, y: 60 });

    canvas.dispatchEvent(make("pointerdown", 300, 60, { button: 2 }));
    canvas.dispatchEvent(make("pointerdown", 120, 60, { button: 0 }));
    expect(field.lend).toHaveBeenCalledOnce();
  });
});
