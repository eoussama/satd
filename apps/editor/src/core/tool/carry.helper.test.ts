import type { ITestStage } from "../../test/pointer.ts";
import type { ICarried } from "../types/tool.type.ts";

import { undoLabel } from "@satd/history";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite, key, mountStage } from "../../test/pointer.ts";
import { TYPING_PART } from "../consts/part.const.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { carryTool, followCarried } from "./carry.helper.ts";
import { placeTextDraw } from "./draw-drag.helper.ts";



const BOX: ICarried = { kind: ETextDrawKind.BOX, name: "Box", picked: null };

let stage: ITestStage;

/**
 * @description
 * Press a tool of the toolbox, which is at the left of the window and not on the canvas
 *
 * @param carried - What it carries
 * @param init - What else the press says
 */
function press(carried: ICarried = BOX, init: PointerEventInit = {}): void {
  carryTool(new PointerEvent("pointerdown", { pointerId: 1, isPrimary: true, button: 0, pointerType: "mouse", clientX: 10, clientY: 10, ...init }), carried);
}

/**
 * @description
 * Have the pointer do something in the window
 *
 * @param type - What it does
 * @param clientX - Where it is
 * @param clientY - Where it is
 * @param init - What else the event says
 */
function point(type: string, clientX: number, clientY: number, init: PointerEventInit = {}): void {
  window.dispatchEvent(new PointerEvent(type, { pointerId: 1, buttons: type === "pointermove" ? 1 : 0, clientX, clientY, ...init }));
}

/**
 * @description
 * List the TextDraws of the document
 *
 * @returns Where each is
 */
function places(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(({ name, position }) => `${name} ${position.x} ${position.y}`);
}

describe("carrying a tool onto the canvas", () => {
  beforeEach(() => {
    stage = mountStage();
    stage.container.dataset.slot = "canvas";
    // The window is the canvas from 100 pixels on, and the toolbox before that.
    document.elementFromPoint = (x: number) => x >= 100 ? stage.container : document.body;
  });

  afterEach(() => {
    point("pointercancel", 0, 0);
    stage.dispose();
    vi.useRealTimers();
  });

  it("should make one where it is let go of, right as a click there with its tool does, as one step that one undo takes back", () => {
    placeTextDraw({ x: 203, y: 97 }, ETextDrawKind.BOX, false);

    const [clicked] = useDocumentStore.getState().history.present.state.textdraws;

    useDocumentStore.getState().undo();
    press();
    point("pointermove", 203, 97);
    point("pointerup", 203, 97);

    const { history, selection } = useDocumentStore.getState();

    expect(history.present.state.textdraws).toEqual([clicked]);
    expect(selection).toEqual([clicked?.id]);
    expect(undoLabel(history)).toBe("Add box");

    useDocumentStore.getState().undo();
    expect(places()).toEqual([]);
  });

  it("should catch on what is near as a click does, and not with Control held", () => {
    addSprite("a", 200, 100);
    press({ ...BOX, kind: ETextDrawKind.SPRITE });
    point("pointermove", 302, 150);
    point("pointerup", 302, 150);
    press({ ...BOX, kind: ETextDrawKind.SPRITE });
    point("pointermove", 302, 250);
    point("pointerup", 302, 250, { ctrlKey: true });

    const [, caught, free] = useDocumentStore.getState().history.present.state.textdraws;

    expect(caught?.position.x).toBe(300);
    expect(free?.position.x).toBe(302);
  });

  it("should make nothing outside of the canvas, with Escape, and as the pointer is taken away", () => {
    press();
    point("pointermove", 300, 300);
    expect(useToolStore.getState().carried).toEqual(BOX);
    point("pointerup", 50, 300);
    expect(useToolStore.getState().carried).toBeNull();

    press();
    point("pointermove", 300, 300);
    window.dispatchEvent(key("keydown", "Escape"));
    expect(useToolStore.getState().carried).toBeNull();
    point("pointerup", 300, 300);

    press();
    point("pointermove", 300, 300);
    point("pointercancel", 300, 300);
    point("pointerup", 300, 300);

    expect(places()).toEqual([]);
  });

  it("should leave a press that hardly moves, one of another button and one of a second finger alone", () => {
    press();
    point("pointermove", 13, 12);
    expect(useToolStore.getState().carried).toBeNull();
    point("pointerup", 13, 12);

    press(BOX, { button: 2 });
    press(BOX, { isPrimary: false });
    point("pointermove", 300, 300);

    expect(useToolStore.getState().carried).toBeNull();
  });

  it("should leave a finger that goes up or down on what scrolls to the browser, and carry once it goes to the side", () => {
    const list = document.body.appendChild(document.createElement("div"));
    const press = new PointerEvent("pointerdown", { pointerId: 1, isPrimary: true, button: 0, pointerType: "touch", clientX: 10, clientY: 100 });

    // A word in it is what the finger is on.
    list.style.touchAction = "pan-y";
    Object.defineProperty(press, "target", { value: list.appendChild(document.createElement("span")) });
    carryTool(press, BOX);
    point("pointermove", 14, 60, { pointerType: "touch" });
    expect(useToolStore.getState().carried).toBeNull();
    point("pointermove", 90, 60, { pointerType: "touch" });
    expect(useToolStore.getState().carried).toEqual(BOX);
    list.remove();
  });

  it("should give up once the pointer comes back without its button, which was let go of where the page hears nothing", () => {
    press();
    point("pointermove", 300, 300);
    point("pointermove", 320, 300, { buttons: 0 });
    expect(useToolStore.getState().carried).toBeNull();
    point("pointerup", 320, 300);
    expect(places()).toEqual([]);
  });

  it("should keep a menu from opening over what is carried, and let one open after it", () => {
    const ask = (): boolean => window.dispatchEvent(new MouseEvent("contextmenu", { cancelable: true }));

    press();
    point("pointermove", 300, 300);
    expect(ask()).toBe(false);
    point("pointerup", 50, 300);
    expect(ask()).toBe(true);
  });

  it("should keep the click a browser makes of the drag from the button it began on, and none after it", () => {
    vi.useFakeTimers();

    const onClick = vi.fn();
    const button = document.body.appendChild(document.createElement("button"));

    button.addEventListener("click", onClick);
    press();
    point("pointermove", 300, 300);
    point("pointerup", 12, 12);
    button.click();
    expect(onClick).not.toHaveBeenCalled();

    vi.runAllTimers();
    button.click();
    expect(onClick).toHaveBeenCalledOnce();
    button.remove();
  });

  it("should count what is dragged out of a picker as picked once it is let go of on the canvas, and close the picker", () => {
    useToolStore.getState().openPicker(ETextDrawKind.SPRITE);
    press({ kind: ETextDrawKind.SPRITE, name: "LD_BEAT:cross", picked: { sprite: "LD_BEAT:cross" } });
    point("pointermove", 60, 60);
    point("pointerup", 60, 60);

    expect(useToolStore.getState()).toMatchObject({ picker: ETextDrawKind.SPRITE, picked: { sprite: null } });

    press({ kind: ETextDrawKind.SPRITE, name: "LD_BEAT:cross", picked: { sprite: "LD_BEAT:cross" } });
    point("pointermove", 300, 200);
    point("pointerup", 300, 200);

    expect(useToolStore.getState()).toMatchObject({ picker: null, picked: { sprite: "LD_BEAT:cross" } });
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.text).toBe("LD_BEAT:cross");
  });

  it("should give the focus back to what had it before the press when a picker that was out of the way is back", () => {
    const field = document.body.appendChild(document.createElement("input"));

    field.focus();
    press({ kind: ETextDrawKind.SPRITE, name: "LD_BEAT:cross", picked: { sprite: "LD_BEAT:cross" } });
    point("pointermove", 300, 200);
    field.blur();
    point("pointerup", 50, 200);
    expect(document.activeElement).toBe(field);
    field.remove();
  });

  it("should have a text take what is typed next, and put down the hand and the tool that was taken up", async () => {
    await TYPING_PART.load();
    useViewStore.getState().toggleHand();
    useToolStore.getState().take(ETextDrawKind.BOX);
    press({ kind: ETextDrawKind.TEXT, name: "Text", picked: null });
    point("pointermove", 300, 200);
    point("pointerup", 300, 200);

    expect(useTypingStore.getState().typed?.id).toBe(useDocumentStore.getState().selection[0]);
    expect(useToolStore.getState().tool).toBeNull();
    expect(useViewStore.getState().hand).toBe(false);
  });

  it("should have what says what is carried go along with the pointer, and say where something would be made", () => {
    const ghost = document.createElement("div");

    press();
    point("pointermove", 60, 40);

    const stop = followCarried(ghost);

    expect(ghost.style.transform).toBe("translate(72px, 50px)");
    expect(ghost.hasAttribute("data-over")).toBe(false);

    point("pointermove", 300, 200);
    expect(ghost.style.transform).toBe("translate(312px, 210px)");
    expect(ghost.hasAttribute("data-over")).toBe(true);

    // A finger covers what is under it.
    point("pointermove", 300, 200, { pointerType: "touch" });
    expect(ghost.style.transform).toBe("translate(312px, 148px)");

    stop();
    point("pointermove", 400, 200);
    expect(ghost.style.transform).toBe("translate(312px, 148px)");
  });
});
