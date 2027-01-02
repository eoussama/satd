import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { insertVerbatim, typeKey, watchTyping } from "./typing.helper.ts";



/**
 * @description
 * Put something in a field, and the caret after it
 *
 * @param field - The field
 * @param text - What to put in
 * @param start - Where it goes
 * @param end - Where what it takes the place of ends
 */
function put(field: HTMLInputElement | HTMLTextAreaElement, text: string, start: number, end: number): void {
  field.value = `${field.value.slice(0, start)}${text}${field.value.slice(end)}`;
  field.setSelectionRange(start + text.length, start + text.length);
}

/**
 * @description
 * Do something to a field the way a browser does: it tells of it before, does it unless it is kept from it, and tells of it after
 *
 * @param field - The field, with the caret or the selection where it happens
 * @param inputType - What the browser calls it
 * @param data - What comes in
 */
function enter(field: HTMLInputElement | HTMLTextAreaElement, inputType: string, data: string): void {
  const before = new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType, data });

  field.dispatchEvent(before);

  if (!before.defaultPrevented) {
    put(field, data, field.selectionStart ?? 0, field.selectionEnd ?? 0);
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType, data }));
  }
}

/**
 * @description
 * Type some letters in a field, one after the other
 *
 * @param field - The field
 * @param letters - The letters
 */
function type(field: HTMLInputElement | HTMLTextAreaElement, letters: string): void {
  for (const letter of letters) {
    enter(field, "insertText", letter);
  }
}

/**
 * @description
 * A key press with nothing else held
 */
const HIT = { key: "", ctrlKey: false, metaKey: false, shiftKey: false };

describe("what is typed in a field", () => {
  let stop: () => void = () => {};
  const seen: Array<string> = [];

  /**
   * @description
   * Make a field with something in it, and the caret at its end
   *
   * @param html - The field
   * @param value - What is in it
   * @returns The field
   */
  const make = <T extends HTMLInputElement | HTMLTextAreaElement = HTMLInputElement>(html: string, value: string = ""): T => {
    document.body.innerHTML = html;

    const field = document.body.firstElementChild as T;

    field.value = value;
    field.focus();
    field.setSelectionRange(value.length, value.length);
    field.addEventListener("input", () => seen.push(field.value));

    return field;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    seen.length = 0;
    stop = watchTyping();
  });

  afterEach(() => {
    stop();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });

  it("should come in as a space where a Mac or Linux types another one, and nothing else should ever stand in the field", () => {
    const field = make("<textarea></textarea>");

    type(field, "Hello\u00A0big\u202Fworld");

    expect(field.value).toBe("Hello big world");
    expect(seen.join("")).not.toMatch(/[\u00A0\u202F]/);
  });

  it("should stay as it is where it was in the field before and is only put there again", () => {
    const field = make<HTMLTextAreaElement>("<textarea></textarea>");

    type(field, "a");
    insertVerbatim(field, "\u201C\u00A0\u201D");
    expect(field.value).toBe("a\u201C\u00A0\u201D");

    // Safari tells of it beforehand as well.
    Object.assign(document, {
      execCommand: (_: string, __: boolean, data: string) => {
        enter(field, "insertText", data);

        return true;
      },
    });
    insertVerbatim(field, "\u201C");
    Reflect.deleteProperty(document, "execCommand");
    expect(field.value).toBe("a\u201C\u00A0\u201D\u201C");

    type(field, "\u201D");
    vi.runAllTimers();
    expect(field.value).toBe("a\u201C\u00A0\u201D\u201C\"");
  });

  it("should come in where the caret is, in place of what is selected, and leave the caret after it", () => {
    const field = make("<input>", "one two");

    field.setSelectionRange(3, 4);
    enter(field, "insertText", "\u2014");

    expect(field.value).toBe("one--two");
    expect(field.selectionStart).toBe(5);
  });

  it("should be nothing for what does not show, with what is selected left as it is", () => {
    const field = make("<input>", "one");

    field.setSelectionRange(0, 3);
    enter(field, "insertFromPaste", "\u200B\uFEFF");

    expect(field.value).toBe("one");
  });

  it("should be plain when it is pasted, on one line in a field of one line and on several in one of several", () => {
    const line = make("<input>");

    enter(line, "insertFromPaste", "\u201Ca\u201D\u00A0b\r\nc\u2028\r\n");

    expect(line.value).toBe("\"a\" b c");

    const lines = make("<textarea></textarea>");

    enter(lines, "insertFromPaste", "\u201Ca\u201D\u00A0b\r\nc\u2028d");

    expect(lines.value).toBe("\"a\" b\nc\nd");
  });

  it("should be plain when it is dropped, wherever that is, with what was there left as it is", () => {
    const field = make("<input>", "\u00A0ab");

    // A browser tells of a drop before it puts the caret where it lands.
    field.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertFromDrop", data: "x\u00A0y" }));
    put(field, "x\u00A0y", 2, 2);
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertFromDrop" }));

    expect(field.value).toBe("\u00A0ax yb");
    expect(field.selectionStart).toBe(5);
  });

  it("should be what was typed where the system puts something else in its place", () => {
    const field = make("<textarea></textarea>", "say \"");

    field.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertReplacementText", data: "\u201C" }));
    put(field, "\u201C", 4, 5);
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertReplacementText", data: "\u201C" }));
    vi.runAllTimers();

    expect(field.value).toBe("say \"");
    expect(field.selectionStart).toBe(5);
  });

  it("should stay two spaces where the system makes a full stop and a space of them", () => {
    const field = make("<textarea></textarea>", "a b");

    field.setSelectionRange(2, 2);
    field.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertText", data: ". " }));
    put(field, ". ", 1, 2);
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: ". " }));

    expect(field.value).toBe("a  b");
    expect(field.selectionStart).toBe(3);
  });

  it("should stay two spaces where the system selects the first to put a full stop and a space in its place", () => {
    const field = make("<textarea></textarea>", "a ");

    field.setSelectionRange(1, 2);
    enter(field, "insertText", ". ");

    expect(field.value).toBe("a  ");
    expect(field.selectionStart).toBe(3);
  });

  it("should still be a full stop when one is typed before a space", () => {
    const field = make("<textarea></textarea>", "a b");

    field.setSelectionRange(1, 1);
    type(field, ".");

    expect(field.value).toBe("a. b");
    expect(field.selectionStart).toBe(2);
  });

  it("should be one letter where the accent comes by itself", () => {
    const field = make("<input>", "cafe");

    type(field, "\u0301s");

    expect(field.value).toBe("caf\u00E9s");
  });

  it("should be left to an input method until it is done, and be plain then", () => {
    const field = make("<textarea></textarea>", "a");
    const compose = (typed: string, from: number): void => {
      field.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, inputType: "insertCompositionText", data: typed, isComposing: true }));
      put(field, typed, from, field.value.length);
      field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertCompositionText", data: typed, isComposing: true }));
    };

    field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    compose("\u3000", 1);
    compose("\uFF1A\uFF11", 1);

    expect(field.value).toBe("a\uFF1A\uFF11");

    field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "\uFF1A\uFF11" }));
    vi.runAllTimers();

    expect(field.value).toBe("a:1");
    expect(field.selectionStart).toBe(3);
  });

  it("should be plain in the next field where one went away in the middle of composing", () => {
    make("<input>").dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));

    const field = make("<input>");

    type(field, "\u00A0");

    expect(field.value).toBe(" ");
  });

  it("should be a letter with its accent once a dead key composed it", () => {
    const field = make("<input>", "caf");

    field.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    put(field, "\u00B4", 3, 3);
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertCompositionText", data: "\u00B4", isComposing: true }));

    expect(field.value).toBe("caf\u00B4");

    put(field, "\u00E9", 3, 4);
    field.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "\u00E9" }));
    vi.runAllTimers();

    expect(field.value).toBe("caf\u00E9");
  });

  it("should be a number where one is taken: a minus for any dash, and digits for those of other languages", () => {
    const field = make("<input inputmode=\"decimal\">");

    type(field, "\u2014\u0661\uFF12,5");

    expect(field.value).toBe("-12,5");
  });

  it("should keep its quotes and its dashes in a name that is free to be anything, and have plain spaces there too", () => {
    const field = make("<input data-free-name>");

    enter(field, "insertFromPaste", "\u201CHUD\u201D\u00A0\u2014 e\u0301\u200B\n");

    expect(field.value).toBe("\u201CHUD\u201D \u2014 \u00E9");
  });

  it("should leave what an undo brings back, what is read only and what is no field of text alone", () => {
    const field = make("<input>", "a\u00A0");

    field.dispatchEvent(new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "historyUndo" }));
    field.value = "a\u00A0b";
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "historyUndo" }));

    expect(field.value).toBe("a\u00A0b");

    for (const other of [make("<input type=\"password\">"), make("<input readonly>"), make("<input data-as-typed>")]) {
      const event = new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertText", data: "\u00A0" });

      other.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    }
  });

  it("should come in as it is once nobody watches", () => {
    const field = make("<input>");

    stop();
    type(field, "\u00A0");

    expect(field.value).toBe("\u00A0");
  });

  it("should be typed by the browser itself where it can, for an undo to take it back", () => {
    const field = make("<input>", "a");
    const run = vi.fn((_command: string, _shows: boolean, text: string) => {
      put(field, text, field.selectionStart ?? 0, field.selectionEnd ?? 0);

      return true;
    });

    vi.stubGlobal("document", Object.assign(document, { execCommand: run }));
    type(field, "\u00A0");

    expect(run.mock.calls).toEqual([["insertText", false, " "]]);
    expect(field.value).toBe("a ");

    Reflect.deleteProperty(document, "execCommand");
    vi.unstubAllGlobals();
  });

  it("should have a key of the editor's own typed as one of the keyboard is, in a field of code as well, and nowhere else", () => {
    const field = make("<input>", "a");
    const code = document.createElement("div");
    const run = vi.fn(() => true);

    code.contentEditable = "true";
    Object.assign(document, { execCommand: run });
    typeKey(field, { ...HIT, key: "b" }, true);
    typeKey(code, { ...HIT, key: "c" }, true);
    typeKey(field, { ...HIT, key: "Backspace" }, false);
    typeKey(code, { ...HIT, key: "Backspace" }, false);
    typeKey(field, { ...HIT, key: "z", ctrlKey: true }, false);
    typeKey(field, { ...HIT, key: "Z", metaKey: true, shiftKey: true }, false);
    typeKey(document.body, { ...HIT, key: "b" }, true);
    typeKey(null, { ...HIT, key: "b" }, true);

    expect(run.mock.calls).toEqual([["insertText", false, "b"], ["insertText", false, "c"], ["delete", false, ""], ["undo"], ["redo"]]);

    Reflect.deleteProperty(document, "execCommand");
  });

  it("should have the other keys do in a field what they do in a browser", () => {
    const field = make("<textarea></textarea>", "one\nfour\n\u{1F600}");

    /**
     * @description
     * Press keys one after the other from a place in the text
     *
     * @param at - Where the caret is
     * @param keys - The keys, those with Shift behind a caret
     * @returns What is selected then, and which way
     */
    const press = (at: number, ...keys: ReadonlyArray<string>): ReadonlyArray<unknown> => {
      field.setSelectionRange(at, at);
      keys.forEach(key => typeKey(field, { ...HIT, key: key.replace("^", ""), shiftKey: key.startsWith("^") }, false));

      return [field.selectionStart, field.selectionEnd, field.selectionDirection];
    };

    expect(press(1, "ArrowLeft", "ArrowLeft")).toEqual([0, 0, "forward"]);
    expect(press(9, "ArrowRight")).toEqual([11, 11, "forward"]);
    expect(press(6, "Home")).toEqual([4, 4, "forward"]);
    expect(press(6, "End")).toEqual([8, 8, "forward"]);
    expect(press(8, "ArrowUp")).toEqual([3, 3, "forward"]);
    expect(press(2, "ArrowUp")).toEqual([0, 0, "forward"]);
    expect(press(2, "ArrowDown")).toEqual([6, 6, "forward"]);
    expect(press(5, "ArrowDown", "ArrowDown")).toEqual([11, 11, "forward"]);
    expect(press(2, "^ArrowLeft", "^Home")).toEqual([0, 2, "backward"]);
    expect(press(2, "^ArrowLeft", "^ArrowRight", "^ArrowRight")).toEqual([2, 3, "forward"]);
    expect(press(1, "^ArrowRight", "ArrowLeft")).toEqual([1, 1, "forward"]);
    expect(press(1, "^ArrowRight", "ArrowRight")).toEqual([2, 2, "forward"]);
    expect(press(1, "PageUp").slice(0, 2)).toEqual([1, 1]);

    typeKey(field, { ...HIT, key: "a", ctrlKey: true }, false);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 11]);
  });

  it("should have Backspace and Delete take out a character beside the caret, or what is selected", () => {
    const field = make("<input>", "abcd");

    field.setSelectionRange(2, 2);
    typeKey(field, { ...HIT, key: "Delete" }, false);
    expect(field.value).toBe("abd");
    typeKey(field, { ...HIT, key: "Backspace" }, false);
    expect(field.value).toBe("ad");
    field.setSelectionRange(2, 2);
    typeKey(field, { ...HIT, key: "Delete" }, false);
    field.setSelectionRange(0, 0);
    typeKey(field, { ...HIT, key: "Backspace" }, false);
    expect(field.value).toBe("ad");
    field.select();
    typeKey(field, { ...HIT, key: "Delete" }, false);
    expect(field.value).toBe("");
  });

  it("should end what was typed before what is pasted, for an undo to take back the paste alone", () => {
    const field = make("<input type=\"text\">", "one");
    const done: Array<string> = [];

    vi.spyOn(field, "setSelectionRange").mockImplementation(() => done.push("ended"));
    vi.stubGlobal("document", Object.assign(document, { execCommand: () => done.push("put in") > 0 }));
    enter(field, "insertFromPaste", "\u00A0two");
    enter(field, "insertText", "\u00A0");

    expect(done).toEqual(["ended", "put in", "put in"]);

    Reflect.deleteProperty(document, "execCommand");
    vi.unstubAllGlobals();
  });
});
