import type { TNullable } from "@eoussama/core";

import { toPlainName, toPlainNumber, toPlainText } from "./plain.helper.ts";



/*
 * How whatever is typed, pasted or dropped in a field comes in as what is meant by it.
 *
 * It is heard on the window, for every field of one line or of several there is, the ones of a search in code included.
 * What comes in is changed on its way, where the browser lets it be, so that nothing else ever stands in the field and one undo
 * takes it back. What the browser only tells of once it is there is changed right after: what is dropped, what an input method
 * composed, and the full stop some systems make of two spaces. What stood in the field before is left alone, whatever it holds.
 *
 * What is meant depends on what the field is for:
 *
 * - One that takes numbers says so with its input mode.
 * - One for a name that is free to be anything, such as that of a project, is marked with data-free-name.
 * - One that takes every character as it is, such as that of a password, is marked with data-as-typed.
 * - Any other takes something of the game or of Pawn.
 *
 * The fields of code are for core/code/plain.helper.ts.
 */

/**
 * @description
 * A field that is typed in
 */
type TField = HTMLInputElement | HTMLTextAreaElement;

/**
 * @description
 * What a field held before something came in
 */
interface IBefore {

  /**
   * @description
   * The field
   */
  readonly field: TField;

  /**
   * @description
   * What it held
   */
  readonly value: string;

  /**
   * @description
   * Where the caret was, or where what was selected ended
   */
  readonly caret: number;
}

/**
 * @description
 * What a field for a name that is free to be anything is marked with
 */
const FREE_NAME = "data-free-name";

/**
 * @description
 * What a field is marked with that takes every character as it is typed, as that of a password does
 */
const AS_TYPED = "data-as-typed";

/**
 * @description
 * The kinds of input that are typed in as text
 */
const TEXT_TYPES: ReadonlyArray<string> = ["text", "search"];

/**
 * @description
 * The input modes of the fields that take numbers
 */
const NUMBER_MODES: ReadonlyArray<string> = ["decimal", "numeric"];

/**
 * @description
 * The ways something comes in where the caret is, or in place of what is selected. What is dropped lands elsewhere, and what a system
 * replaces is not what is selected.
 */
const INSERTED_AT_CARET: ReadonlyArray<string> = ["insertText", "insertFromPaste", "insertFromYank"];

/**
 * @description
 * What a browser calls it when the system puts something else in place of what was typed, such as curly quotes.
 * It moves the caret once more after it has told of it.
 */
const REPLACEMENT = "insertReplacementText";

/**
 * @description
 * Whether what comes in now is to stay as it is
 */
let isVerbatim = false;

/**
 * @description
 * Find the field something happens in
 *
 * @param target - What it happens in
 * @returns The field, or null when it is none that is typed in
 */
function findField(target: TNullable<EventTarget>): TNullable<TField> {
  const isField = target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && TEXT_TYPES.includes(target.type));

  return isField && !target.readOnly && !target.hasAttribute(AS_TYPED) ? target : null;
}

/**
 * @description
 * Tell what is meant by something that comes into a field
 *
 * @param field - The field
 * @param text - What comes in
 * @returns What is meant. A field of one line has a space where a line ends.
 */
function toPlain(field: TField, text: string): string {
  const isLong = field instanceof HTMLTextAreaElement;
  // The end of the line comes along with a word that is copied out of a file.
  const typed = isLong ? text : text.replace(/[\n\r\u2028\u2029]+$/, "");

  if (field.hasAttribute(FREE_NAME)) {
    return toPlainName(typed);
  }

  const plain = NUMBER_MODES.includes(field.inputMode) ? toPlainNumber(typed) : toPlainText(typed);

  return isLong ? plain : plain.replaceAll("\n", " ");
}

/**
 * @description
 * Put a text in a field, in place of what is selected there, as if it were typed. The browser does it where it can,
 * for the text to be part of what an undo takes back.
 *
 * @param field - The field, which has the focus
 * @param text - The text
 */
export function insert(field: TField, text: string): void {
  // The one way there is to have the browser type something. It is old, and every browser has it.
  const isTyped = typeof document.execCommand === "function" && document.execCommand(text === "" ? "delete" : "insertText", false, text);

  if (!isTyped) {
    const start = field.selectionStart ?? 0;

    field.setRangeText(text, start, field.selectionEnd ?? start);
    field.setSelectionRange(start + text.length, start + text.length);
    field.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
  }
}

/**
 * @description
 * Put a text in a field as `insert` does, and have all of it stay as it is: it was in the field before, and nobody typed it
 *
 * @param field - The field, which has the focus
 * @param text - The text
 */
export function insertVerbatim(field: TField, text: string): void {
  isVerbatim = true;

  try {
    insert(field, text);
  }
  finally {
    isVerbatim = false;
  }
}

/**
 * @description
 * Move the caret of a field as the arrow keys, Home and End do, and what is selected along with it while Shift is held.
 * Up and down go by the lines as they were typed, and to an end of the text where there is no further one.
 *
 * @param field - The field
 * @param key - The key, as a browser names it
 * @param isSelecting - Whether what the caret goes over is selected
 */
function moveCaret(field: TField, key: string, isSelecting: boolean): void {
  const { selectionDirection, value } = field;
  const start = field.selectionStart ?? 0;
  const end = field.selectionEnd ?? start;
  const [anchor, head] = selectionDirection === "backward" ? [end, start] : [start, end];
  // What is selected is left by its own end, and no character further.
  const isLeaving = start !== end && !isSelecting;
  const first = value.slice(0, head).lastIndexOf("\n") + 1;
  const last = head + (value.slice(head).split("\n")[0]?.length ?? 0);
  const above = value.slice(0, Math.max(0, first - 1)).lastIndexOf("\n") + 1;
  const below = value.slice(last + 1).split("\n")[0]?.length ?? 0;

  const places: Readonly<Record<string, number>> = {
    ArrowLeft: isLeaving ? start : head - (Array.from(value.slice(0, head)).at(-1)?.length ?? 0),
    ArrowRight: isLeaving ? end : head + (Array.from(value.slice(head)).at(0)?.length ?? 0),
    ArrowUp: first === 0 ? 0 : Math.min(above + head - first, first - 1),
    ArrowDown: last === value.length ? last : last + 1 + Math.min(head - first, below),
    Home: first,
    End: last,
  };
  const place = places[key];

  if (place !== undefined) {
    const from = isSelecting ? anchor : place;

    field.setSelectionRange(Math.min(from, place), Math.max(from, place), place < from ? "backward" : "forward");
  }
}

/**
 * @description
 * Do what a browser does with a key in what has the focus, where nothing else takes it: a character comes in where the caret is, in a field of code too.
 * In any other field Backspace and Delete take one out, or what is selected, the arrow keys, Home and End move the caret,
 * and with Control or Command A selects all there is and Z takes back what was typed.
 *
 * @param target - What has the focus, or null when nothing has it
 * @param press - The key press
 * @param isTyped - Whether it types a character
 */
export function typeKey(target: TNullable<Element>, press: Pick<KeyboardEvent, "ctrlKey" | "key" | "metaKey" | "shiftKey">, isTyped: boolean): void {
  const { ctrlKey, key, metaKey, shiftKey } = press;
  const field = findField(target);

  if (field === null) {
    if (isTyped && target instanceof HTMLElement && target.isContentEditable) {
      document.execCommand("insertText", false, key);
    }
  }
  else if (isTyped) {
    insert(field, key);
  }
  else if (ctrlKey || metaKey) {
    const letter = key.toLowerCase();

    if (letter === "a") {
      field.select();
    }
    else if (letter === "z" && typeof document.execCommand === "function") {
      document.execCommand(shiftKey ? "redo" : "undo");
    }
  }
  else if (key === "Backspace" || key === "Delete") {
    if (field.selectionStart === field.selectionEnd) {
      moveCaret(field, key === "Delete" ? "ArrowRight" : "ArrowLeft", true);
    }

    // At an end of the text there is nothing to take out.
    if (field.selectionStart !== field.selectionEnd) {
      insert(field, "");
    }
  }
  else {
    moveCaret(field, key, shiftKey);
  }
}

/**
 * @description
 * Find what came into a field
 *
 * @param before - What the field held before
 * @param value - What it holds now
 * @returns Where it starts in the field, and where it ends
 */
function findInserted(before: string, value: string): readonly [start: number, end: number] {
  const most = Math.min(before.length, value.length);
  let start = 0;
  let after = 0;

  while (start < most && before[start] === value[start]) {
    start++;
  }

  while (after < most - start && before.at(-1 - after) === value.at(-1 - after)) {
    after++;
  }

  return [start, value.length - after];
}

/**
 * @description
 * Have what came into a field be what is meant by it
 *
 * @param before - What the field held before
 */
function settle(before: IBefore): void {
  const { field, value: held, caret } = before;
  const { value } = field;
  const [first, end] = findInserted(held, value);
  const now = field.selectionStart ?? value.length;

  if (first >= end) {
    return;
  }

  // Two spaces typed one after the other: the system put a full stop in place of the first. An accent goes with the letter before it.
  const isStop = value.slice(first, end) === "." && held[first] === " " && caret === first + 1 && now === end + 1;
  const start = /^\p{M}/u.test(value.slice(first, end)) ? Math.max(0, first - 1) : first;
  const typed = value.slice(start, end);
  const plain = isStop ? " " : toPlain(field, typed);

  if (plain !== typed) {
    const next = start + plain.length + Math.max(0, now - end);

    field.setSelectionRange(start, end);
    insert(field, plain);
    field.setSelectionRange(next, next);
  }
}

/**
 * @description
 * Have whatever comes into any field of the window be what is meant by it, from now on
 *
 * @returns Stops it
 */
export function watchTyping(): () => void {
  let before: TNullable<IBefore> = null;
  let isComposing = false;

  /**
   * @description
   * Take note of what a field holds before something comes in
   *
   * @param field - The field
   */
  const note = (field: TField): void => {
    before = { field, value: field.value, caret: field.selectionEnd ?? 0 };
  };

  /**
   * @description
   * Change what is about to come in where the caret is, if the browser can be kept from it.
   * An accent goes with the letter before it, and what is composed is the input method's until it is done.
   *
   * @param event - What the browser is about to do
   */
  const onBeforeInput = (event: InputEvent): void => {
    const field = isVerbatim ? null : findField(event.target);

    // A field that is gone while something is composed in it never tells that this is over.
    isComposing &&= event.isComposing || before?.field === event.target;

    if (field === null || isComposing || event.isComposing) {
      return;
    }

    note(field);

    const { data, inputType } = event;

    if (data === null || !event.cancelable || !INSERTED_AT_CARET.includes(inputType) || /^\p{M}/u.test(data)) {
      return;
    }

    const plain = toPlain(field, data);

    if (plain !== data) {
      event.preventDefault();

      // Safari takes what a page types for more of what was typed before it, and an undo would take back both. Setting what is selected ends the typing.
      if (inputType !== "insertText") {
        field.setSelectionRange(field.selectionStart, field.selectionEnd);
      }

      if (plain !== "") {
        insert(field, plain);
      }
    }
  };

  /**
   * @description
   * Have what came into a field be what is meant by it, once the browser is done with it
   */
  const settleSoon = (): void => {
    const known = before;

    setTimeout(() => {
      if (known !== null && known === before && !isComposing) {
        settle(known);
      }
    });
  };

  /**
   * @description
   * Change what has come in, where it could not be changed on its way. What an undo brings back is left as it is.
   *
   * @param event - What the browser did
   */
  const onInput = (event: Event): void => {
    const field = findField(event.target);
    const { inputType = "" } = event as Partial<InputEvent>;

    // What was noted before is no longer what the field held.
    before = isVerbatim ? null : before;

    if (field === null || before?.field !== field || isComposing || !inputType.startsWith("insert")) {
      return;
    }

    if (inputType === REPLACEMENT) {
      settleSoon();
    }
    else {
      settle(before);
    }
  };

  /**
   * @description
   * Leave a field to the input method that composes in it
   *
   * @param event - The composing beginning
   */
  const onCompositionStart = (event: CompositionEvent): void => {
    const field = findField(event.target);

    if (field !== null) {
      note(field);
      isComposing = true;
    }
  };

  /**
   * @description
   * Change what was composed, once the browser is done with it. Some browsers tell of the last of it only after this.
   */
  const onCompositionEnd = (): void => {
    isComposing = false;
    settleSoon();
  };

  // They are heard on the way down, before a component is told that its field changed.
  window.addEventListener("beforeinput", onBeforeInput, true);
  window.addEventListener("input", onInput, true);
  window.addEventListener("compositionstart", onCompositionStart, true);
  window.addEventListener("compositionend", onCompositionEnd, true);

  return () => {
    window.removeEventListener("beforeinput", onBeforeInput, true);
    window.removeEventListener("input", onInput, true);
    window.removeEventListener("compositionstart", onCompositionStart, true);
    window.removeEventListener("compositionend", onCompositionEnd, true);
  };
}
