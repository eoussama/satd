import type { ITypingField } from "../types/typing.type.ts";

import { createTextDraw } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { toTextAim } from "./aim.helper.ts";
import { toFieldText } from "./break.helper.ts";
import { createTypingField } from "./field.helper.ts";



/**
 * @description
 * What is told of what happens in the field
 */
const told = { onType: vi.fn(), onRead: vi.fn(), onLeave: vi.fn(), onEnd: vi.fn() };

let element: HTMLTextAreaElement;
let field: ITypingField;

/**
 * @description
 * Go into a text with all of it selected
 *
 * @param text - The text, as the document has it
 * @param value - What the field holds by then, which is the text unless given
 */
function open(text: string, value: string = toFieldText(text)): void {
  const textdraw = createTextDraw({ id: "a", name: "a", text, textSize: { x: 1280, y: 1280 } });

  useDocumentStore.getState().change("Add", document => addTextDraw(document, textdraw));
  element = document.body.appendChild(document.createElement("textarea"));
  element.value = value;
  element.dataset.settled = "";
  element.focus();
  element.select();
  field = createTypingField({ aim: toTextAim(textdraw), element, stay: "stay", ...told });
  field.refresh();
}

/**
 * @description
 * Press a key in the field. What the browser would do with it is done where nothing else takes it: a letter comes in, and Backspace takes one out.
 *
 * @param key - The key, as a browser names it
 * @param init - What is held with it
 * @returns Whether it was kept from the browser
 */
function press(key: string, init: KeyboardEventInit = {}): boolean {
  const isKept = !element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }));
  const isErasing = key === "Backspace" || key === "Delete";

  if (!isKept && (isErasing || key.length === 1 || key === "Enter") && init.ctrlKey !== true) {
    enter(isErasing ? `deleteContent${key === "Delete" ? "Forward" : "Backward"}` : "insertText", isErasing ? null : key === "Enter" ? "\n" : key);
  }

  if (init.repeat !== true) {
    element.dispatchEvent(new KeyboardEvent("keyup", { key, bubbles: true }));
  }

  return isKept;
}

/**
 * @description
 * Put something in the field as the browser does, with the caret after it
 *
 * @param text - What is put there
 * @param start - Where what it takes the place of starts
 * @param end - Where that ends
 */
function put(text: string, start: number, end: number): void {
  element.value = element.value.slice(0, start) + text + element.value.slice(end);
  element.setSelectionRange(start + text.length, start + text.length);
}

/**
 * @description
 * Tell of something an input method does
 *
 * @param type - What it does, such as "compositionstart"
 * @param data - What it composes
 */
function compose(type: string, data: string): void {
  // The test environment leaves out what is composed.
  element.dispatchEvent(Object.defineProperty(new CompositionEvent(type, { bubbles: true }), "data", { value: data }));
}

/**
 * @description
 * Have the browser do something to what the field holds, unless that is taken from it
 *
 * @param inputType - What it does, as it calls it
 * @param data - What comes in, or null for nothing
 */
function enter(inputType: string, data: string | null): void {
  const { selectionEnd, selectionStart } = element;

  if (!element.dispatchEvent(new InputEvent("beforeinput", { inputType, data, bubbles: true, cancelable: true }))) {
    return;
  }

  const isOne = selectionStart === selectionEnd && data === null;
  const start = isOne && inputType.endsWith("Backward") ? Math.max(0, selectionStart - 1) : selectionStart;
  const end = isOne && inputType.endsWith("Forward") ? selectionEnd + 1 : selectionEnd;

  put(data ?? "", start, end);
  element.dispatchEvent(new InputEvent("input", { inputType, data, bubbles: true }));
}

/**
 * @description
 * Read what the document says by now
 *
 * @returns The text
 */
function readText(): string | undefined {
  return useDocumentStore.getState().history.present.state.textdraws[0]?.text;
}

/**
 * @description
 * Read where the caret is in the text of the document
 *
 * @returns Where what is selected starts and ends
 */
function readCaret(): readonly [number | undefined, number | undefined] {
  const { typed } = useTypingStore.getState();

  return [typed?.start, typed?.end];
}

describe("the field behind a text that is typed on the canvas", () => {
  beforeEach(() => {
    useViewStore.setState({ stage: { x: 0, y: 0, width: 1000, height: 800 } });
  });

  afterEach(() => {
    field.dispose();
    element.remove();
    vi.clearAllMocks();
  });

  it("should say what is selected as it is gone into, and change nothing", () => {
    open("~r~Item~n~shop");

    const { history } = useDocumentStore.getState();

    expect(readCaret()).toEqual([0, 14]);
    expect(useTypingStore.getState().typed?.text).toBe("~r~Item~n~shop");
    expect(element.hasAttribute("data-settled")).toBe(true);
    expect(useDocumentStore.getState().history).toBe(history);
    expect(told.onType).not.toHaveBeenCalled();
    expect(told.onRead).toHaveBeenCalledOnce();
  });

  it("should take what the field holds that the document does not have", () => {
    open("Item", "Sw");

    expect(readText()).toBe("Sw");
  });

  it("should have each letter in the document at once, as one step, with the panels told to wait first", () => {
    open("Item");

    const steps = useDocumentStore.getState().history.past.length;

    told.onType.mockImplementationOnce(() => expect(readText()).toBe("Item"));
    press("A");
    press("Enter");
    press("B");

    expect(readText()).toBe("A~n~B");
    expect(readCaret()).toEqual([5, 5]);
    expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);
    expect(told.onType).toHaveBeenCalledTimes(3);
    expect(element.hasAttribute("data-settled")).toBe(false);
  });

  it("should select a code with Backspace first, and take it out with the next", () => {
    open("A~r~B");
    field.select(4, 4);

    press("Backspace");
    expect([readText(), readCaret()]).toEqual(["A~r~B", [1, 4]]);

    press("Backspace");
    expect([readText(), readCaret()]).toEqual(["AB", [1, 1]]);
  });

  it("should stop at a code while the key is held, until it is pressed anew", () => {
    open("A~r~BC");
    field.select(6, 6);

    press("Backspace", { repeat: false });

    for (let count = 0; count < 5; count++) {
      element.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", repeat: true, bubbles: true }));
      enter("deleteContentBackward", null);
    }

    expect([readText(), readCaret()]).toEqual(["A~r~", [1, 4]]);

    element.dispatchEvent(new KeyboardEvent("keyup", { key: "Backspace", bubbles: true }));
    press("Backspace");
    expect(readText()).toBe("A");
  });

  it("should take a word and a line out by itself, and a new line with one press", () => {
    open("one two~n~three");
    field.select(7, 7);
    enter("deleteWordBackward", null);
    expect(readText()).toBe("one ~n~three");

    field.select(12, 12);
    enter("deleteSoftLineBackward", null);
    expect(readText()).toBe("one ~n~");

    press("Backspace");
    expect(readText()).toBe("one ");
  });

  it("should go over codes and along the lines of the game, and select with Shift", () => {
    open("~r~AB~n~CD");
    field.select(0, 0);

    expect(press("ArrowRight")).toBe(true);
    expect(readCaret()).toEqual([3, 3]);
    expect(press("ArrowRight")).toBe(false);

    press("ArrowDown");
    expect(readCaret()[0]).toBeGreaterThan(7);
    press("PageUp", { shiftKey: true });
    expect(readCaret()[0]).toBe(0);
    expect(useTypingStore.getState().typed?.isBackward).toBe(true);
  });

  it("should take a caret out of a code the browser puts it in, the way it was going", () => {
    open("A~red~B");
    field.select(0, 0);

    element.setSelectionRange(3, 3);
    document.dispatchEvent(new Event("selectionchange"));
    expect(readCaret()).toEqual([6, 6]);

    element.setSelectionRange(4, 4);
    document.dispatchEvent(new Event("selectionchange"));
    expect(readCaret()).toEqual([1, 1]);
  });

  it("should go by where the caret is with the next key, though the browser has not told of it yet", () => {
    open("A~r~B");
    field.select(5, 5);
    element.setSelectionRange(4, 4);
    press("Backspace");

    expect([readText(), readCaret()]).toEqual(["A~r~B", [1, 4]]);
  });

  it("should end with Escape, and with Enter and Control or Command, and keep either from everything else", () => {
    const heard = vi.fn();

    open("A");
    window.addEventListener("keydown", heard);
    expect([press("Escape"), press("Enter", { ctrlKey: true }), press("Enter", { metaKey: true })]).toEqual([true, true, true]);
    window.removeEventListener("keydown", heard);

    expect(told.onLeave).toHaveBeenCalledTimes(3);
    expect(heard).not.toHaveBeenCalled();
    expect(readText()).toBe("A");
  });

  it("should leave the keys of an input method to it, and say what it composes until it is done", async () => {
    open("Caf shop");
    field.select(3, 3);
    compose("compositionstart", "");
    compose("compositionupdate", "ni");
    put("ni", 3, 3);
    element.dispatchEvent(new InputEvent("input", { inputType: "insertCompositionText", data: "ni", isComposing: true }));

    expect(useTypingStore.getState().typed?.composed).toEqual([3, 5]);
    expect(press("Escape", { isComposing: true })).toBe(false);

    // Nothing else is put in the field meanwhile, and what is typed is what the text says in the end.
    useDocumentStore.getState().change("Elsewhere", document => editTextDraws(document, ["a"], textdraw => ({ ...textdraw, text: "Other" })));
    field.take("Other");
    expect(element.value).toBe("Cafni shop");

    compose("compositionend", "ni");
    await vi.waitFor(() => expect(useTypingStore.getState().typed?.composed).toBeNull());
    expect(readText()).toBe("Cafni shop");
    expect(told.onLeave).not.toHaveBeenCalled();
  });

  it("should hand out what is selected as it is written, and take it out where it is cut", () => {
    open("A~n~~r~B");

    const copy = new ClipboardEvent("copy", { clipboardData: new DataTransfer(), cancelable: true });
    const cut = new ClipboardEvent("cut", { clipboardData: new DataTransfer(), cancelable: true });

    element.dispatchEvent(copy);
    expect(copy.clipboardData?.getData("text/plain")).toBe("A~n~~r~B");
    expect(readText()).toBe("A~n~~r~B");

    element.dispatchEvent(cut);
    expect(cut.clipboardData?.getData("text/plain")).toBe("A~n~~r~B");
    expect(readText()).toBe("");

    const nothing = new ClipboardEvent("copy", { clipboardData: new DataTransfer(), cancelable: true });

    element.dispatchEvent(nothing);
    expect(nothing.defaultPrevented).toBe(false);
  });

  it("should have a new line that is pasted as a token be one", () => {
    open("A");
    enter("insertFromPaste", "B~n~~r~C");

    expect(element.value).toBe("B\n~r~C");
    expect(readText()).toBe("B~n~~r~C");
  });

  it("should end as something else takes the focus, and only rest while the window has not the keyboard", () => {
    open("A");
    element.dispatchEvent(new FocusEvent("blur"));
    expect(told.onEnd).not.toHaveBeenCalled();

    element.blur();
    expect(told.onEnd).toHaveBeenCalledOnce();
  });

  it("should take another text with the caret as near as there is room for", () => {
    open("one two three");
    field.select(13, 13);
    field.take("~n~short");

    expect([element.value, readCaret()]).toEqual(["\nshort", [8, 8]]);
    expect(field.readText()).toBe("~n~short");
    expect(element.hasAttribute("data-settled")).toBe(true);
  });

  it("should take a text that is put in it as if it were typed, in one change, with a part of it selected and the canvas where it is", () => {
    open("one~n~two three");

    const heard = vi.fn();
    const { camera } = useViewStore.getState();

    // The words are out of view: whoever gives them a color is not taken to them.
    useViewStore.getState().panBy({ x: 0, y: -3000 });

    const moved = useViewStore.getState().camera;

    element.addEventListener("input", heard);
    field.put("one~n~~y~two ~w~three", 9, 12);

    expect(moved).not.toEqual(camera);
    expect(useViewStore.getState().camera).toBe(moved);
    expect(heard).toHaveBeenCalledOnce();
    expect([element.value, readCaret()]).toEqual(["one\n~y~two ~w~three", [9, 12]]);
    expect([element.selectionStart, element.selectionEnd]).toEqual([7, 10]);
    expect(readText()).toBe("one~n~~y~two ~w~three");
    expect(element.hasAttribute("data-settled")).toBe(false);
  });

  it("should tell that words were given a color until something else is selected or typed", () => {
    open("one two");

    const isColored = (): boolean | undefined => useTypingStore.getState().typed?.isColored;

    field.select(4, 7);
    expect(isColored()).toBe(false);

    field.put("one ~y~two", 7, 10);
    expect(isColored()).toBe(true);

    field.refresh();
    expect(isColored()).toBe(true);

    field.select(7, 9);
    expect(isColored()).toBe(false);

    field.select(7, 10);
    expect(isColored()).toBe(false);
  });

  it("should know what is selected once the focus is back, though the browser selects it only after it told of that", async () => {
    open("one two three");
    field.select(4, 7);

    element.setSelectionRange(0, 0);
    element.dispatchEvent(new FocusEvent("focus"));
    element.setSelectionRange(4, 7);
    await Promise.resolve();
    expect(readCaret()).toEqual([4, 7]);
  });

  it("should lie under the pointer until the browser has opened its menu there, with what was selected selected", async () => {
    open("A~r~B");
    field.select(0, 1);
    field.lend({ x: 200, y: 100 });
    expect([element.style.left, element.style.top, element.style.pointerEvents]).toEqual(["188px", "88px", "auto"]);

    // The press puts the caret somewhere in it.
    element.setSelectionRange(5, 5);
    document.dispatchEvent(new Event("selectionchange"));
    expect(readCaret()).toEqual([0, 1]);

    const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    const heard = vi.fn();

    document.body.addEventListener("contextmenu", heard);
    element.dispatchEvent(menu);
    document.body.removeEventListener("contextmenu", heard);

    expect([element.selectionStart, element.selectionEnd, menu.defaultPrevented]).toEqual([0, 1, false]);
    expect(heard).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(element.style.pointerEvents).toBe(""));
  });

  it("should hear of nothing once it is let go of", () => {
    open("A");
    field.dispose();
    press("B");

    expect(readText()).toBe("A");
  });
});
