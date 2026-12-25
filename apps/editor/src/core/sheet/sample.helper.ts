import type { DecorationSet } from "@codemirror/view";

import { StateField } from "@codemirror/state";
import { Decoration, EditorView, WidgetType } from "@codemirror/view";
import { SHEET_SAMPLE } from "../consts/sheet.const.ts";
import { readingField } from "./field-state.helper.ts";



/**
 * @description
 * What a TextDraw looks like in the text, faint and out of reach, under a text that has none
 */
class Sample extends WidgetType {
  /**
   * @description
   * Make the sample
   *
   * @returns The element
   */
  toDOM(): HTMLElement {
    const sample = document.createElement("div");

    sample.className = "cm-sample";
    sample.ariaHidden = "true";
    sample.textContent = SHEET_SAMPLE;

    return sample;
  }
}

/**
 * @description
 * The sample, at the end of the text
 */
const WIDGET = Decoration.widget({ widget: new Sample(), side: 1, block: true });

/**
 * @description
 * Show whoever has not written a TextDraw yet what one looks like, for as long as the text has none.
 * It is no part of the text, and goes with the first one.
 */
export const SAMPLE = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update: (value, transaction) => {
    const reading = transaction.state.field(readingField);

    if (reading === null) {
      return value.map(transaction.changes);
    }

    return reading.rules.length === 0 ? Decoration.set([WIDGET.range(transaction.newDoc.length)]) : Decoration.none;
  },
  provide: field => EditorView.decorations.from(field),
});
