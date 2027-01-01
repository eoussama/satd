import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { ITypingAim } from "../types/typing.type.ts";

import { invariant } from "@eoussama/core";
import { createTextDraw, EPieceKind } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { editPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { editCopies, knowPrefabs, revisePrefab } from "../../test/prefabs.ts";
import { makeCard } from "../../test/settings.ts";
import { findLastFocus } from "../command-menu/field.helper.ts";
import { CARET_BLINK } from "../consts/typing.const.ts";
import { addTextDraw, removeTextDraws } from "../document/document.helper.ts";
import { updateHere } from "../prefab/follow.helper.ts";
import { findCopyTextAt } from "../prefab/text.helper.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { toCopyAim, toPieceAim, toTextAim } from "./aim.helper.ts";
import { toFieldText } from "./break.helper.ts";
import { beginTyping, isOverText, pressText, releaseText } from "./session.helper.ts";



let canvas: HTMLElement;
let stays = 0;

/**
 * @description
 * Go into a text with all of it selected
 *
 * @param text - What it says
 * @returns The field behind it
 */
function begin(text: string = "Item"): HTMLTextAreaElement {
  useDocumentStore.getState().change("Add", document => addTextDraw(document, createTextDraw({ id: "a", name: "title", text, position: { x: 100, y: 50 } })), null, ["a"]);

  return go();
}

/**
 * @description
 * Find the text in the document
 *
 * @returns The TextDraw
 */
function findText(): ITextDraw {
  return useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "a") ?? createTextDraw({ id: "a", name: "title" });
}

/**
 * @description
 * Go into the text that is there
 *
 * @returns The field behind it
 */
function go(): HTMLTextAreaElement {
  return goInto(toTextAim(findText()));
}

/**
 * @description
 * Go into a text
 *
 * @param aim - The text
 * @returns The field behind it
 */
function goInto(aim: TNullable<ITypingAim>): HTMLTextAreaElement {
  const field = canvas.appendChild(document.createElement("textarea"));

  invariant(aim, "There is no text to go into");
  field.value = toFieldText(aim.textdraw.text);
  field.focus();
  field.select();
  beginTyping(aim, field, `stay-${++stays}`);

  return field;
}

/**
 * @description
 * Have the field hold something else, as if it were typed
 *
 * @param field - The field
 * @param value - What it holds then
 */
function type(field: HTMLTextAreaElement, value: string): void {
  field.value = value;
  field.setSelectionRange(value.length, value.length);
  field.dispatchEvent(new InputEvent("input", { inputType: "insertText", data: value, bubbles: true }));
}

/**
 * @description
 * Read what the document says by now
 *
 * @returns The text, or nothing once it is gone
 */
function readText(): string | undefined {
  return useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "a")?.text;
}

describe("a stay in a text on the canvas", () => {
  beforeEach(() => {
    canvas = document.body.appendChild(document.createElement("main"));
    canvas.dataset.slot = "canvas";
    canvas.tabIndex = 0;
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
  });

  afterEach(() => {
    vi.useRealTimers();
    (document.activeElement as HTMLElement | null)?.blur();
    canvas.remove();
  });

  it("should show what is typed for as long as the field has the focus, and take the field away after that", async () => {
    const field = begin();

    expect(useTypingStore.getState().typed).toMatchObject({ id: "a", text: "Item", start: 0, end: 4 });
    expect(isOverText({ x: 105, y: 60 })).toBe(true);

    field.blur();

    expect(useTypingStore.getState().typed).toBeNull();
    expect(isOverText({ x: 105, y: 60 })).toBe(false);
    await vi.waitFor(() => expect(field.isConnected).toBe(false));
    expect(pressText(new PointerEvent("pointerdown"), { x: 105, y: 60 })).toBe(false);
    expect(() => releaseText()).not.toThrow();
  });

  it("should give the keys to the canvas as a key ends it, and say so, with the text still selected", () => {
    const field = begin();

    type(field, "Sword");
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

    expect(document.activeElement).toBe(canvas);
    expect(readText()).toBe("Sword");
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("Done typing. title is selected.");
  });

  it("should be one step, and the next one another", () => {
    const field = begin();
    const steps = (): number => useDocumentStore.getState().history.past.length;
    const before = steps();

    type(field, "S");
    type(field, "Sw");
    field.blur();
    expect(steps()).toBe(before + 1);

    const next = go();

    type(next, "x");
    next.blur();
    expect(steps()).toBe(before + 2);

    useDocumentStore.getState().undo();
    expect(readText()).toBe("Sw");
    useDocumentStore.getState().undo();
    expect(readText()).toBe("Item");
  });

  it("should be no step where nothing was typed, and where the text is what it was in the end", () => {
    const field = begin();
    const { history } = useDocumentStore.getState();

    field.blur();
    expect(useDocumentStore.getState().history).toBe(history);

    const next = go();

    type(next, "Items");
    type(next, "Item");
    next.blur();
    expect(useDocumentStore.getState().history).toMatchObject({ past: history.past, present: history.present, future: [] });
  });

  it("should take its step back as soon as the text is what it was, with all that hung on it: a ring says how full it is again", () => {
    editPiece(EPieceKind.RADIAL);

    const { history } = useDocumentStore.getState();
    const field = goInto(toPieceAim(history.present.state, history.present.state.groups.find(isPiece) as TPieceGroup, new Set()));

    type(field, "60% hp");
    expect(readSaid().values).toMatchObject({ "text": "60% hp", "text-kind": "own" });
    expect(readTextDraw("radial_label").text).toBe("60% hp");
    expect(useTypingStore.getState().typed?.text).toBe("60% hp");

    type(field, "60%");
    expect(useDocumentStore.getState().history.present).toBe(history.present);
    expect(readSaid().values["text-kind"]).toBe("percent");

    // It is a step again with the next letter.
    type(field, "HP");
    field.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    expect(readSaid().values).toMatchObject({ "text": "HP", "text-kind": "own" });
    expect(useDocumentStore.getState().history.past).toHaveLength(history.past.length + 1);
    expect(useDocumentStore.getState().selectedGroups).toEqual(["radial"]);
    expect(useAnnounceStore.getState().said.at(-1)?.message).toBe("Done typing. radial is selected.");
  });

  it("should keep what is typed again after an undo of the document took it away, though it is what the text said as one went in", () => {
    const first = begin();

    type(first, "Sword");
    first.blur();

    const field = go();

    useDocumentStore.getState().undo();
    expect(field.value).toBe("Item");

    type(field, "Sword");
    field.blur();
    expect(readText()).toBe("Sword");
    useDocumentStore.getState().undo();
    expect(readText()).toBe("Item");
  });

  it("should end with an undo of the document that selects something else, for nothing to be typed in what is not selected", () => {
    const { change, select, undo } = useDocumentStore.getState();

    begin();
    (document.activeElement as HTMLElement).blur();
    change("Add", document => addTextDraw(document, createTextDraw({ id: "b", name: "other", text: "Other" })), null, ["b"]);
    change("Move", document => editTextDraws(document, ["b"], textdraw => ({ ...textdraw, position: { x: 5, y: 5 } })));
    select(["a"]);
    go();
    undo();

    expect(useDocumentStore.getState().selection).toEqual(["b"]);
    expect(useTypingStore.getState().typed).toBeNull();
    expect(document.activeElement).toBe(canvas);
  });

  it("should hold the panels until the letter is on the screen, and let them go on at once as it ends", async () => {
    const field = begin();

    type(field, "S");
    expect(useToolStore.getState().held?.history.present.state.textdraws[0]?.text).toBe("Item");

    await vi.waitFor(() => expect(useToolStore.getState().held).toBeNull());

    type(field, "Sw");
    field.blur();
    expect(useToolStore.getState().held).toBeNull();
  });

  it("should have the status bar say what there is to know once the letter is on the screen, and nothing once it ends", async () => {
    const field = begin("~r~Item");

    expect(useTypingStore.getState().hint).toBeNull();
    await vi.waitFor(() => expect(useTypingStore.getState().hint?.first).toBe("Type the text."));

    type(field, "~g~");
    expect(useTypingStore.getState().hint?.first).toBe("Type the text.");
    await vi.waitFor(() => expect(useTypingStore.getState().hint?.first).toBe("~g~ makes what comes after it green."));

    field.blur();
    expect(useTypingStore.getState().hint).toBeNull();
  });

  it("should have the caret come and go, and show with everything that is done", () => {
    vi.useFakeTimers();

    const field = begin();
    const isLit = (): boolean | undefined => useTypingStore.getState().typed?.isLit;

    expect(isLit()).toBe(true);
    vi.advanceTimersByTime(CARET_BLINK);
    expect(isLit()).toBe(false);

    type(field, "S");
    expect(isLit()).toBe(true);
    vi.advanceTimersByTime(CARET_BLINK * 2);
    expect(isLit()).toBe(true);

    field.blur();
    vi.advanceTimersByTime(CARET_BLINK * 3);
    expect(useTypingStore.getState().typed).toBeNull();
  });

  it("should have it stand still where the system asks for less motion", () => {
    vi.useFakeTimers();
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    begin();
    vi.advanceTimersByTime(CARET_BLINK);

    expect(useTypingStore.getState().typed?.isLit).toBe(true);
    vi.restoreAllMocks();
  });

  it("should have it stand still while the window has not the keyboard, and go on once it has", () => {
    vi.useFakeTimers();

    const field = begin();
    const hasFocus = vi.spyOn(document, "hasFocus").mockReturnValue(false);

    field.dispatchEvent(new FocusEvent("blur"));
    vi.advanceTimersByTime(CARET_BLINK);
    expect(useTypingStore.getState().typed).toMatchObject({ isActive: false, isLit: true });

    hasFocus.mockRestore();
    field.dispatchEvent(new FocusEvent("focus"));
    vi.advanceTimersByTime(CARET_BLINK);
    expect(useTypingStore.getState().typed).toMatchObject({ isActive: true, isLit: false });
  });

  it("should bring the caret in as the keyboard of a tablet comes up over it, and not for a bar that is lower than one", () => {
    const seen = Object.assign(new EventTarget(), { offsetTop: 0, height: window.innerHeight });

    vi.stubGlobal("visualViewport", seen);
    begin();
    useViewStore.getState().panBy({ x: 0, y: 500 });

    const { camera } = useViewStore.getState();

    seen.height = window.innerHeight - 60;
    seen.dispatchEvent(new Event("resize"));
    expect(useViewStore.getState().camera).toBe(camera);

    seen.height = 300;
    seen.dispatchEvent(new Event("resize"));
    expect(useViewStore.getState().camera.y).toBeGreaterThan(camera.y);
    vi.unstubAllGlobals();
  });

  it("should take in what something else makes of the text", () => {
    const field = begin();

    type(field, "Sword");
    useDocumentStore.getState().change("Elsewhere", document => editTextDraws(document, ["a"], textdraw => ({ ...textdraw, text: "A~n~shield" })));

    expect(field.value).toBe("A\nshield");
    expect(useTypingStore.getState().typed?.text).toBe("A~n~shield");
  });

  it.each([
    ["deleted", () => useDocumentStore.getState().change("Delete", document => removeTextDraws(document, ["a"]))],
    ["hidden", () => useDocumentStore.getState().setHidden(["a"], true)],
    ["no text anymore", () => useDocumentStore.getState().change("Font", document => editTextDraws(document, ["a"], textdraw => ({ ...textdraw, font: 4 })))],
    ["in another project", () => useProjectStore.setState({ id: "other" })],
  ])("should end as it is %s, with the keys for the canvas", (_, change) => {
    const field = begin();

    change();

    expect(useTypingStore.getState().typed).toBeNull();
    expect(field.isConnected).toBe(false);
    expect(document.activeElement).toBe(canvas);
  });

  it("should leave the canvas as it is where some of the text is in view, and bring the caret in where none is", () => {
    const field = begin();
    const { camera } = useViewStore.getState();

    expect(camera).toEqual({ x: 0, y: 0, zoom: 1 });
    field.blur();
    useViewStore.getState().panBy({ x: 3000, y: 0 });
    go();

    expect(useViewStore.getState().camera.x).toBeGreaterThan(-1000);
  });

  it("should have one text typed at a time", async () => {
    const first = begin();
    const second = go();

    await vi.waitFor(() => expect(first.isConnected).toBe(false));
    expect(second.isConnected).toBe(true);
    expect(useTypingStore.getState().typed).not.toBeNull();
  });

  it("should end at once where the text is gone by then", () => {
    const field = canvas.appendChild(document.createElement("textarea"));

    field.focus();
    beginTyping(toTextAim(findText()), field, "stay");

    expect(useTypingStore.getState().typed).toBeNull();
    expect(document.activeElement).toBe(canvas);
  });

  it("should end as what is typed in a copy of a prefab goes nowhere: an undo took the copy back to the prefab as it was, or that is gone", () => {
    const card = makeCard();
    const dearer = revisePrefab(card, "price", { text: "$9" });
    const goIntoTitle = (): HTMLTextAreaElement => {
      const { locked, select } = useDocumentStore.getState();

      select([], ["Card"]);

      const text = findCopyTextAt(["title"]);

      return goInto(text === null ? null : toCopyAim(useDocumentStore.getState().history.present.state, text, locked));
    };

    knowPrefabs(card);
    editCopies(nest(), card, 0);
    knowPrefabs(dearer);
    updateHere([dearer]);

    const field = goIntoTitle();

    type(field, "Rifle");
    expect(readTextDraw("title").text).toBe("Rifle");
    expect(document.activeElement).toBe(field);

    useDocumentStore.getState().undo();
    expect(document.activeElement).toBe(field);

    useDocumentStore.getState().undo();
    expect(readTextDraw("price").text).toBe("$1,200");
    expect(document.activeElement).toBe(canvas);
    expect(useTypingStore.getState().typed).toBeNull();

    useDocumentStore.getState().redo();
    goIntoTitle();
    usePrefabStore.getState().forget("card");
    expect(document.activeElement).toBe(canvas);
  });

  it("should have a dialog that took the focus give it to the canvas as it closes", () => {
    const dialog = document.body.appendChild(document.createElement("div"));
    const button = dialog.appendChild(document.createElement("button"));
    const field = begin();

    dialog.setAttribute("role", "dialog");
    field.dispatchEvent(new FocusEvent("blur", { relatedTarget: button }));
    expect(useTypingStore.getState().typed).not.toBeNull();

    button.focus();

    // The test environment does not say what took the focus.
    if (useTypingStore.getState().typed !== null) {
      field.dispatchEvent(new FocusEvent("blur", { relatedTarget: button }));
    }

    dialog.remove();
    expect(findLastFocus()).toBe(canvas);
  });

  it("should do nothing on a page with no canvas", () => {
    canvas.dataset.slot = "other";
    begin();

    expect(useTypingStore.getState().typed).toBeNull();
  });
});
