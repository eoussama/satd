import type { EditorState, Extension } from "@codemirror/state";
import type { TNullable } from "@eoussama/core";

import { Prec } from "@codemirror/state";
import { EditorView, ViewPlugin } from "@codemirror/view";



/**
 * @description
 * What a field of code does with the characters that come into it that look like others or do not show (@satd/plain)
 */
export interface IPlainOptions {

  /**
   * @description
   * Tell what is meant by what is typed or composed
   *
   * @param text - What is typed, with the letter before it where it is an accent
   * @param state - The field, with the caret where it is typed
   * @returns What is meant
   */
  readonly toTyped: (text: string, state: EditorState) => string;

  /**
   * @description
   * Tell what is meant by code that is pasted or dropped
   *
   * @param text - The code, as it came in
   * @param state - The field, as it was before, with the caret where the code goes
   * @returns The code that is meant
   */
  readonly toPasted: (text: string, state: EditorState) => string;
}

/**
 * @description
 * Check if something that is typed starts with an accent that goes with the letter before it
 *
 * @param text - What is typed
 * @returns True if it does, false otherwise
 */
function isAccent(text: string): boolean {
  return /^\p{M}/u.test(text);
}

/**
 * @description
 * Have whatever comes into a field of code be what is meant by it, as fields of one line have it (core/character/typing.helper.ts).
 * What is typed goes on as if the plain character were typed, so that a brace is closed and a quote is passed as ever,
 * whichever keyboard they come from. What an input method composes is its own until it is done.
 *
 * @param options - What is meant by what is typed and by what is pasted
 * @returns The extension
 */
export function createPlainInput(options: IPlainOptions): Extension {
  const composing = ViewPlugin.define((view) => {
    let started = -1;

    /**
     * @description
     * Make what was composed plain, once the field has all of it
     */
    const settle = (): void => {
      const { state } = view;
      const { head } = state.selection.main;

      if (started === -1 || view.composing) {
        return;
      }

      const from = Math.min(started, head);
      const typed = state.sliceDoc(from, head);
      const plain = options.toTyped(typed, state);

      started = -1;

      if (plain !== typed) {
        view.dispatch({ changes: { from, to: head, insert: plain }, selection: { anchor: from + plain.length }, userEvent: "input.type" });
      }
    };

    /**
     * @description
     * Take note of where composing begins
     */
    const onStart = (): void => {
      started = view.state.selection.main.from;
    };

    /**
     * @description
     * Wait for the field to have read the last of what was composed, which it does right after
     */
    const onEnd = (): void => {
      setTimeout(settle);
    };

    view.contentDOM.addEventListener("compositionstart", onStart);
    view.contentDOM.addEventListener("compositionend", onEnd);

    return {
      update: ({ changes }) => {
        started = started === -1 ? started : changes.mapPos(started, -1);
      },
      destroy: () => {
        started = -1;
        view.contentDOM.removeEventListener("compositionstart", onStart);
        view.contentDOM.removeEventListener("compositionend", onEnd);
      },
    };
  });

  const typing = EditorView.inputHandler.of((view, from, to, text) => {
    const { state } = view;
    const start = isAccent(text) ? Math.max(0, from - 1) : from;
    const typed = `${state.sliceDoc(start, from)}${text}`;
    // Several lines at once are what a program types and no hand, with the tabs they are indented by.
    const plain = /[\t\n]/.test(text) ? options.toPasted(text, state) : options.toTyped(typed, state);

    if (view.composing || plain === typed) {
      return false;
    }

    const { main } = state.selection;
    const insert = (): ReturnType<EditorState["update"]> => state.update(
      start === main.from && to === main.to ? state.replaceSelection(plain) : { changes: { from: start, to, insert: plain }, selection: { anchor: start + plain.length } },
      { scrollIntoView: true, userEvent: "input.type" },
    );

    // A system may put a curly quote in place of the straight one that is there: it stays as it is.
    if (state.sliceDoc(start, to) === plain) {
      return true;
    }

    // Whatever else listens to what is typed hears of the plain character, as if that were the key.
    if (plain !== "" && !state.facet(EditorView.inputHandler).some(handle => handle(view, start, to, plain, insert))) {
      view.dispatch(insert());
    }

    return true;
  });

  let dropped: TNullable<number> = null;

  // What is dropped goes where the pointer is, and the caret goes there only after it.
  const dropping = EditorView.domEventHandlers({
    drop: ({ clientX, clientY, dataTransfer }, view) => {
      dropped = (dataTransfer?.getData("Text") ?? "") === "" ? null : view.posAtCoords({ x: clientX, y: clientY }, false);

      return false;
    },
  });

  const pasting = EditorView.clipboardInputFilter.of((text, state) => {
    const at = dropped;

    dropped = null;

    return options.toPasted(text, at === null ? state : state.update({ selection: { anchor: at } }).state);
  });

  return [composing, Prec.highest(typing), dropping, pasting];
}
