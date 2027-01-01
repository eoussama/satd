import type { KeyBinding } from "@codemirror/view";

import { foldAll, foldKeymap, foldService, indentService, unfoldAll } from "@codemirror/language";
import { toKeyPress } from "../shortcuts/press.helper.ts";
import { getPlatform } from "../utils/platform.ts";
import { readingField } from "./field-state.helper.ts";
import { findFrom } from "./reading.helper.ts";



/**
 * @description
 * What folds at a line: the rule, the palette, the settings or the group that opens on it and closes on a later one
 */
export const FOLDS = foldService.of((state, from, to) => {
  const reading = state.field(readingField);

  if (reading === null) {
    return null;
  }

  const rule = reading.rules[findFrom(reading.rules, to + 1) - 1];
  const blocks = [rule, ...reading.palettes, ...reading.settings, ...reading.groups].filter(block => block !== undefined).filter(({ closed, end, open }) => closed && open >= from && open < to && end > to);
  const block = blocks.at(-1);

  return block === undefined ? null : { from: block.open + 1, to: block.end - 1 };
});

/**
 * @description
 * What Control and Alt do with each bracket of a US keyboard: fold every block there is, and unfold them all
 */
const FOLD_EACH: Readonly<Record<string, typeof foldAll>> = { BracketLeft: foldAll, BracketRight: unfoldAll };

/**
 * @description
 * The keys that fold and unfold. Many keyboards type the brackets with AltGr, which a browser on Windows can tell as Control and Alt:
 * they are typed then, and fold nothing. The bindings of CodeMirror cannot tell the two apart.
 */
export const FOLD_KEYS: ReadonlyArray<KeyBinding> = [
  ...foldKeymap.filter(({ key }) => key?.startsWith("Ctrl-Alt-") !== true),
  {
    any: (view, event) => {
      const { altKey, code, ctrlKey, metaKey, shiftKey } = toKeyPress(event, getPlatform());

      return ctrlKey && altKey && !metaKey && !shiftKey && FOLD_EACH[code]?.(view) === true;
    },
  },
];

/**
 * @description
 * What a line is indented by: what the line before it is, and one step more after an opening brace. A closing brace goes one step back.
 */
export const INDENTS = indentService.of((context, offset) => {
  const { state, unit } = context;
  const line = context.lineAt(offset);
  const closes = /^\s*\}/.test(line.text.slice(Math.max(0, offset - line.from))) || /^\s*\}/.test(line.text);

  for (let start = line.from; start > 0;) {
    const before = context.lineAt(start - 1, -1);

    if (before.text.trim() !== "") {
      const opens = /\{\s*(?:\/\/.*)?$/.test(before.text);
      const column = context.lineIndent(before.from, -1);

      return Math.max(0, column + (opens ? unit : 0) - (closes ? unit : 0));
    }

    start = state.doc.lineAt(before.from).from;
  }

  return 0;
});
