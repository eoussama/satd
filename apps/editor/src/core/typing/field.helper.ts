import type { TNullable } from "@eoussama/core";
import type { IPoint } from "@satd/viewport";

import type { ITyped, ITypingAim, ITypingField, TTextRange } from "../types/typing.type.ts";

import { EPlatform } from "@satd/keymap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { insert } from "../character/typing.helper.ts";
import { MENU_FIELD_SIZE, MENU_FIELD_TIME } from "../consts/typing.const.ts";
import { changeAtOnce } from "../utils/at-once.ts";
import { getPlatform } from "../utils/platform.ts";
import { retype } from "../words/field.helper.ts";
import { toDocumentText, toFieldPlace, toFieldText, toTextPlace } from "./break.helper.ts";
import { placeField, readShownText, revealCaret } from "./caret.helper.ts";
import { toDrawn } from "./drawn.helper.ts";
import { findCaretMove, findDeletion, leaveCode } from "./move.helper.ts";



/**
 * @description
 * What the field behind a text is made with
 */
interface ITypingFieldInit {

  /**
   * @description
   * The field, which has the focus and all of the text selected, and is marked as settled until something is typed in it
   */
  readonly element: HTMLTextAreaElement;

  /**
   * @description
   * The text it is the field of
   */
  readonly aim: ITypingAim;

  /**
   * @description
   * What tells the changes of this stay in it from all others, for them to be one step
   */
  readonly stay: string;

  /**
   * @description
   * Called before something that was typed goes into the document
   */
  readonly onType: () => void;

  /**
   * @description
   * Called once the stores have what is typed and where the caret is
   */
  readonly onRead: () => void;

  /**
   * @description
   * Called as a key ends the typing
   */
  readonly onLeave: () => void;

  /**
   * @description
   * Called as something else in the page took the focus
   *
   * @param heir - What took it, or null where nothing did
   */
  readonly onEnd: (heir: TNullable<EventTarget>) => void;
}

/**
 * @description
 * What a key press says of itself while an input method has it, in browsers that do not say so otherwise
 */
const COMPOSING_KEY = 229;

/**
 * @description
 * Run the field behind a text that is typed on the canvas. All a field gives is the browser's: letters, input methods, the clipboard, undo, a screen reader.
 * What it holds and where its caret is go to the stores with each change, and are drawn from there. What a browser cannot know is done here:
 *
 * - The keys that go by lines go by those of the game, and a code is gone over in one step. Where the browser puts the caret within one it is taken out of it.
 * - Backspace and Delete beside a code select it, and take it out when pressed again. A key that is held stops there.
 * - What is copied is the text as it is written, and a new line that is pasted as a token is one.
 * - Escape, and Enter with Control or Command, end the typing. So does everything that takes the focus, but for another window.
 *
 * Until something is typed there is nothing in the field to undo, and the keys for that are the document's.
 *
 * @param init - The field, and what is told of what happens in it
 * @returns The field, for what the pointer does and for what else changes the text
 */
export function createTypingField(init: ITypingFieldInit): ITypingField {
  const { aim, element: field, onEnd, onLeave, onRead, onType, stay } = init;
  const { id } = aim.textdraw;
  const isApple = getPlatform() === EPlatform.APPLE;
  const listening = new AbortController();

  // What the field holds as far as the document knows.
  let value = toFieldText(useDocumentStore.getState().history.present.state.textdraws.find(textdraw => textdraw.id === id)?.text ?? "");
  let caret: TTextRange = [field.selectionStart, field.selectionEnd];
  let goal: TNullable<number> = null;
  let composed: TNullable<TTextRange> = null;
  let isHeld = false;
  let isLent = false;
  let isPut = false;
  // What the field held, and what was selected in it, as words were given a color.
  let colored: TNullable<readonly [text: string, start: number, end: number]> = null;

  /**
   * @description
   * Read what the field holds and where its caret is
   *
   * @returns What is typed
   */
  const read = (): ITyped => {
    const { selectionDirection, selectionEnd, selectionStart } = field;
    const [start, end] = [selectionStart, selectionEnd].map(place => toTextPlace(field.value, place)) as [number, number];
    const isBackward = selectionDirection === "backward" && start !== end;

    return {
      ...toDrawn(field.value, isBackward ? start : end),
      id,
      start,
      end,
      isBackward,
      composed: composed === null || composed[0] === composed[1] ? null : [toTextPlace(field.value, composed[0]), toTextPlace(field.value, composed[1])],
      isColored: colored !== null && colored[0] === field.value && colored[1] === selectionStart && colored[2] === selectionEnd,
      isLit: true,
      isActive: document.hasFocus(),
    };
  };

  /**
   * @description
   * Have the stores know what is typed and where the caret is, both at once
   */
  const refresh = (): void => {
    const typed = read();
    const isTyped = field.value !== value;

    value = field.value;
    colored = typed.isColored ? colored : null;

    if (isTyped) {
      onType();
    }

    changeAtOnce(() => {
      useTypingStore.getState().show(typed);

      if (isTyped) {
        useDocumentStore.getState().change(aim.action, document => aim.write(document, typed.text), stay);
      }
    });

    if (!isLent) {
      placeField(field);
    }

    onRead();
  };

  const select = (start: number, end: number, isBackward: boolean = false): void => {
    caret = [toFieldPlace(field.value, start), toFieldPlace(field.value, end)];
    field.setSelectionRange(...caret, isBackward ? "backward" : "forward");
    refresh();
  };

  /**
   * @description
   * Take note of where the browser put the caret. It tells of that only after the next key, so whoever goes by the caret asks here first.
   * One within a code is taken out of it, the way it was going.
   */
  const followCaret = (): void => {
    const { selectionDirection, selectionEnd, selectionStart } = field;
    const isSame = selectionStart === caret[0] && selectionEnd === caret[1];

    // What the browser has typed by now is heard of by itself.
    if (isLent || isPut || isSame || field.value !== value || document.activeElement !== field) {
      return;
    }

    const isBack = selectionStart < caret[0] || selectionEnd < caret[1];

    caret = [selectionStart, selectionEnd];
    refresh();

    const { typed } = useTypingStore.getState();

    if (composed === null && typed !== null) {
      const [start, end] = [typed.start, typed.end].map(place => leaveCode(typed.codes, place, isBack)) as [number, number];

      if (start !== typed.start || end !== typed.end) {
        select(start, end, selectionDirection === "backward");
      }
    }

    revealCaret();
  };

  /**
   * @description
   * Put something where the caret is, or in place of what is selected, as if it were typed
   *
   * @param text - What is put there, which is nothing to take out what is selected
   */
  const type = (text: string): void => {
    insert(field, text);
  };

  /**
   * @description
   * Take the keys that end the typing, those that go by the lines of the game, and those that come to a code
   *
   * @param event - The key going down
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    const { ctrlKey, isComposing, key, keyCode, metaKey, repeat, shiftKey } = event;

    isHeld = repeat;

    if (isComposing || keyCode === COMPOSING_KEY) {
      return;
    }

    followCaret();

    if (key === "Escape" || (key === "Enter" && (ctrlKey || metaKey))) {
      event.preventDefault();
      event.stopPropagation();
      onLeave();

      return;
    }

    const { typed } = useTypingStore.getState();
    const shown = readShownText();
    const move = typed === null || shown === null ? null : findCaretMove(event, typed, shown, goal, isApple);

    goal = move?.goal ?? null;

    if (typed !== null && move !== null) {
      const anchor = !shiftKey ? move.to : typed.isBackward ? typed.end : typed.start;

      event.preventDefault();
      select(Math.min(anchor, move.to), Math.max(anchor, move.to), move.to < anchor);
      revealCaret();
    }
  };

  /**
   * @description
   * Take what is about to be taken out where that has to do with a code or a line, and what is about to come in with a new line written as a token.
   * It is heard of here and not by the keys: the keyboard of a tablet does not say which they are.
   *
   * @param event - What the browser is about to do
   */
  const onBeforeInput = (event: InputEvent): void => {
    const { data, inputType } = event;

    if (event.isComposing || event.defaultPrevented || isPut) {
      return;
    }

    followCaret();

    const broken = data === null ? null : toFieldText(data);

    if (broken !== data && broken !== null && event.cancelable) {
      event.preventDefault();
      // It is a thing of its own for an undo, and not more of what was typed before it.
      field.setSelectionRange(field.selectionStart, field.selectionEnd);
      type(broken);

      return;
    }

    const { typed } = useTypingStore.getState();
    const shown = readShownText();

    if (!inputType.startsWith("delete") || inputType.startsWith("deleteBy") || typed === null || shown === null) {
      return;
    }

    if (typed.start !== typed.end) {
      // The code a key that is held came to stays until the key is pressed anew.
      if (isHeld && typed.codes.some(({ end, isBreak, start }) => !isBreak && start === typed.start && end === typed.end)) {
        event.preventDefault();
      }

      return;
    }

    const deletion = findDeletion(inputType, typed, shown);

    if (deletion === null) {
      return;
    }

    const [start, end] = deletion.range;

    event.preventDefault();

    if (start !== end) {
      select(start, end, start < typed.start);
    }

    if (start !== end && !deletion.isCode) {
      type("");
    }
  };

  /**
   * @description
   * Take what was typed. From then on an undo is the browser's, which has what was typed.
   */
  const onInput = (): void => {
    caret = [field.selectionStart, field.selectionEnd];
    goal = null;
    field.toggleAttribute("data-settled", false);

    // What is put in it is selected once it is there, and the canvas stays where it is.
    if (!isPut) {
      refresh();
      revealCaret();
    }
  };

  /**
   * @description
   * Hand out what is selected as it is written, with the new lines as the game has them, and take it out where it is cut
   *
   * @param event - The browser asking for it
   */
  const onCopy = (event: ClipboardEvent): void => {
    followCaret();

    const { typed } = useTypingStore.getState();

    if (typed === null || typed.start === typed.end) {
      return;
    }

    event.preventDefault();
    event.clipboardData?.setData("text/plain", typed.text.slice(typed.start, typed.end));

    if (event.type === "cut") {
      type("");
    }
  };

  /**
   * @description
   * End the typing as something else in the page has the focus. A window that loses the keyboard leaves the focus where it is, and the caret rests until it is back.
   *
   * @param event - The focus leaving the field
   */
  const onBlur = (event: FocusEvent): void => {
    if (document.activeElement === field) {
      refresh();
    }
    else {
      onEnd(event.relatedTarget);
    }
  };

  const on = <K extends keyof HTMLElementEventMap>(name: K, listener: (event: HTMLElementEventMap[K]) => void): void => {
    field.addEventListener(name, listener, { signal: listening.signal });
  };

  on("keydown", onKeyDown);
  on("keyup", () => {
    isHeld = false;
  });
  on("beforeinput", onBeforeInput);
  on("input", onInput);
  on("compositionstart", () => {
    composed = [field.selectionStart, field.selectionStart];
  });
  on("compositionupdate", ({ data }) => {
    composed = composed === null ? null : [composed[0], composed[0] + data.length];
  });
  on("compositionend", () => {
    composed = null;
    // Some browsers tell of the last of it only after this.
    setTimeout(() => !listening.signal.aborted && refresh());
  });
  on("copy", onCopy);
  on("cut", onCopy);
  on("blur", onBlur);
  on("focus", () => {
    refresh();
    // Safari selects what was selected before only once it is done telling of this.
    queueMicrotask(() => !listening.signal.aborted && refresh());
  });
  // The menu of the canvas is not for what is typed.
  on("contextmenu", event => event.stopPropagation());
  // A browser tells of a caret that moved on the field or on the page.
  on("selectionchange", followCaret);
  document.addEventListener("selectionchange", followCaret, { signal: listening.signal });

  return {
    refresh,
    readText: () => toDocumentText(field.value),

    take(text: string): void {
      const [start, end] = caret;

      value = toFieldText(text);

      // Nothing is put in the field of an input method that is not done. What the field holds in the end is what is typed, and goes into the document then.
      if (composed !== null) {
        return;
      }

      field.value = value;
      // What was typed before cannot be undone in the field anymore.
      field.toggleAttribute("data-settled", true);
      caret = [Math.min(start, value.length), Math.min(end, value.length)];
      field.setSelectionRange(...caret);
      refresh();
    },

    select,

    put(text: string, start: number, end: number): void {
      const next = toFieldText(text);

      isPut = true;
      retype(field, next, toFieldPlace(next, start), toFieldPlace(next, end));
      isPut = false;
      caret = [field.selectionStart, field.selectionEnd];
      colored = [field.value, ...caret];
      refresh();
    },

    lend(place: IPoint): void {
      const { selectionDirection, selectionEnd, selectionStart } = field;
      const back = new AbortController();

      const giveBack = (): void => {
        field.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
      };

      const end = (): void => {
        if (!back.signal.aborted) {
          back.abort();
          isLent = false;
          Object.assign(field.style, { width: "", pointerEvents: "" });
          placeField(field);
        }
      };

      isLent = true;
      Object.assign(field.style, {
        left: `${place.x - MENU_FIELD_SIZE / 2}px`,
        top: `${place.y - MENU_FIELD_SIZE / 2}px`,
        width: `${MENU_FIELD_SIZE}px`,
        height: `${MENU_FIELD_SIZE}px`,
        pointerEvents: "auto",
      });

      // The press puts the caret where it is among the letters of the field, which nobody sees. What was selected is what the menu is about.
      field.addEventListener("mousedown", () => setTimeout(giveBack), { signal: back.signal });
      field.addEventListener("contextmenu", () => {
        giveBack();
        setTimeout(end);
      }, { signal: back.signal });
      window.addEventListener("pointerup", () => setTimeout(end, MENU_FIELD_TIME), { signal: back.signal, capture: true });
    },

    dispose(): void {
      listening.abort();
    },
  };
}
