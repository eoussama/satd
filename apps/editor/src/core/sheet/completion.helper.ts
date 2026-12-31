import type { Completion, CompletionContext, CompletionResult } from "@codemirror/autocomplete";
import type { Extension } from "@codemirror/state";
import type { TNullable } from "@eoussama/core";

import type { ISheetKnowledge, ISheetReading, ISheetSuggestion } from "../types/sheet.type.ts";

import { autocompletion, pickedCompletion } from "@codemirror/autocomplete";
import { insertSheetPalette } from "@satd/dsl";
import { toCssColor } from "../color/color.helper.ts";
import { readingField } from "./field-state.helper.ts";
import { suggest } from "./suggest.helper.ts";



/**
 * @description
 * Make an entry of the list of what the text can go on with
 *
 * @param suggestion - What it can go on with
 * @param index - Its place, which it keeps among those that match what is typed as well as it does
 * @returns The entry
 */
function toCompletion(suggestion: ISheetSuggestion, index: number): Completion & { readonly color?: number } {
  const { back = 0, color, detail, info, insert = suggestion.label, label, palette } = suggestion;

  return {
    label,
    detail,
    info,
    color,
    boost: Math.max(-99, 99 - index),
    apply: (view, completion, from, to) => {
      // A color of a palette the text does not have yet brings the palette along.
      const block = palette === undefined ? null : insertSheetPalette(view.state.doc.toString(), palette);
      const moved = block !== null && block.start <= from ? block.text.length : 0;

      view.dispatch({
        changes: [...block === null ? [] : [{ from: block.start, insert: block.text }], { from, to, insert }],
        selection: { anchor: moved + from + insert.length - back },
        annotations: pickedCompletion.of(completion),
        scrollIntoView: true,
        userEvent: "input.complete",
      });
    },
  };
}

/**
 * @description
 * Make what the list asks for its entries: what the text can go on with where the caret is
 *
 * @param readKnowledge - Tells what there is to pick from beyond the text
 * @param readLast - Tells what the text said when it was read last
 * @returns What the list asks
 */
export function createCompletionSource(readKnowledge: () => ISheetKnowledge, readLast: () => TNullable<ISheetReading>): (context: CompletionContext) => TNullable<CompletionResult> {
  return (context) => {
    const reading = context.state.field(readingField) ?? readLast();
    const found = reading === null ? null : suggest(reading, context.state.doc.toString(), context.pos, context.explicit, readKnowledge());

    return found === null || found.options.length === 0
      ? null
      : { from: found.from, options: found.options.map(toCompletion), validFor: /^(?:\$[\w.]*|@?[\w:-]*)$/ };
  };
}

/**
 * @description
 * Make the square of the color of an entry that is a color
 *
 * @param completion - The entry
 * @returns The square, or null for any other entry
 */
function renderSwatch(completion: Completion): TNullable<HTMLElement> {
  const { color } = completion as Completion & { readonly color?: number };

  if (color === undefined) {
    return null;
  }

  const [swatch, fill] = [document.createElement("span"), document.createElement("span")];

  swatch.className = "cm-swatch bg-checker";
  fill.style.backgroundColor = toCssColor(color);
  swatch.append(fill);

  return swatch;
}

/**
 * @description
 * List what the text can go on with as it is typed, and whenever it is asked for with Ctrl and the space bar.
 * Once a property is taken from the list what it can be follows.
 *
 * @param readKnowledge - Tells what there is to pick from beyond the text
 * @param readLast - Tells what the text said when it was read last
 * @returns The extension
 */
export function createCompletion(readKnowledge: () => ISheetKnowledge, readLast: () => TNullable<ISheetReading>): Extension {
  return autocompletion({
    override: [createCompletionSource(readKnowledge, readLast)],
    icons: false,
    activateOnCompletion: ({ info }) => info !== undefined,
    addToOptions: [{ position: 20, render: renderSwatch }],
  });
}
