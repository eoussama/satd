import type { DecorationSet } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";
import type { ISheetRange } from "@satd/dsl";

import type { ISheetFault, ISheetReading } from "../types/sheet.type.ts";

import { StateEffect, StateField } from "@codemirror/state";
import { Decoration, EditorView } from "@codemirror/view";
import { ESeverity } from "@satd/model";
import { findLongComments } from "./highlight.helper.ts";



/**
 * @description
 * Hand the field what its text says
 */
export const setReading = StateEffect.define<TNullable<ISheetReading>>();

/**
 * @description
 * Hand the field what is to be marked as wrong in its text
 */
export const setFaults = StateEffect.define<ReadonlyArray<ISheetFault>>();

/**
 * @description
 * Hand the field the ids of the TextDraws that are selected
 */
export const setPicked = StateEffect.define<ReadonlySet<string>>();

/**
 * @description
 * What the text says, or null while it was typed on and not read since: every place it tells is another then
 */
export const readingField = StateField.define<TNullable<ISheetReading>>({
  create: () => null,
  update: (value, transaction) => transaction.effects.find(effect => effect.is(setReading))?.value ?? (transaction.docChanged ? null : value),
});

/**
 * @description
 * The ids of the TextDraws that are selected
 */
export const pickedField = StateField.define<ReadonlySet<string>>({
  create: () => new Set(),
  update: (value, transaction) => transaction.effects.find(effect => effect.is(setPicked))?.value ?? value,
});

/**
 * @description
 * The comments of the text that go on over the end of a line. They are looked for again only when something was typed or deleted
 * that can open, close or hide one.
 */
export const commentsField = StateField.define<ReadonlyArray<ISheetRange>>({
  create: state => findLongComments(state.doc.toString()),
  update: (value, transaction) => {
    if (!transaction.docChanged) {
      return value;
    }

    let isTouched = false;

    transaction.changes.iterChanges((from, to, start, end, text) => {
      isTouched ||= /[*/"'\\\n]/.test(text.toString()) || /[*/"'\\\n]/.test(transaction.startState.sliceDoc(from, to)) || value.some(comment => comment.start < to && comment.end > from);
    });

    return isTouched
      ? findLongComments(transaction.newDoc.toString())
      : value.map(comment => ({ start: transaction.changes.mapPos(comment.start), end: transaction.changes.mapPos(comment.end) }));
  },
});

/**
 * @description
 * The mark under what is wrong, by whether it is an error
 */
const FAULT_MARKS = {
  [ESeverity.ERROR]: Decoration.mark({ class: "cm-fault" }),
  [ESeverity.WARNING]: Decoration.mark({ class: "cm-fault cm-fault-warning" }),
};

/**
 * @description
 * What is wrong in the text, with the mark under each
 */
export const faultsField = StateField.define<{ readonly faults: ReadonlyArray<ISheetFault>; readonly marks: DecorationSet }>({
  create: () => ({ faults: [], marks: Decoration.none }),
  update: (value, transaction) => {
    const faults = transaction.effects.find(effect => effect.is(setFaults))?.value;

    if (faults === undefined) {
      return transaction.docChanged ? { faults: [], marks: value.marks.map(transaction.changes) } : value;
    }

    const { length } = transaction.newDoc;
    const marks = faults.filter(fault => fault.start < fault.end && fault.end <= length).map(fault => FAULT_MARKS[fault.severity].range(fault.start, fault.end));

    return { faults, marks: Decoration.set(marks, true) };
  },
  provide: field => EditorView.decorations.from(field, value => value.marks),
});
