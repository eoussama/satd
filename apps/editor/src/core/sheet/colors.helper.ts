import type { Extension, Range } from "@codemirror/state";
import type { DecorationSet, ViewUpdate } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";

import type { TCodeTone } from "../enums/code-tone.enum.ts";
import type { ISheetColorSpot } from "../types/sheet.type.ts";

import { Decoration, EditorView, keymap, ViewPlugin, WidgetType } from "@codemirror/view";
import { t } from "@satd/language";
import { toCssColor } from "../color/color.helper.ts";
import { CODE_COLORS } from "../consts/code.const.ts";
import { ECodeTone } from "../enums/code-tone.enum.ts";
import { getAltName } from "../utils/key-name.ts";
import { commentsField, pickedField, readingField } from "./field-state.helper.ts";
import { highlightSheet } from "./highlight.helper.ts";
import { findFrom } from "./reading.helper.ts";



/**
 * @description
 * A small square of a color that is written in the text, which opens the picker of colors
 */
class Swatch extends WidgetType {
  /**
   * @description
   * The color
   */
  private readonly color: number;

  /**
   * @description
   * Opens the picker, for the color that is written right after the square
   */
  private readonly onPick: (view: EditorView, element: HTMLElement) => void;

  /**
   * @description
   * Make the square of a color
   *
   * @param color - The color
   * @param onPick - Opens the picker, for the color that is written right after the square
   */
  constructor(color: number, onPick: (view: EditorView, element: HTMLElement) => void) {
    super();
    this.color = color;
    this.onPick = onPick;
  }

  /**
   * @description
   * Check if another square is of the same color, and can stand as it is
   *
   * @param other - The other square
   * @returns True if it is, false otherwise
   */
  override eq(other: Swatch): boolean {
    return other.color === this.color;
  }

  /**
   * @description
   * Make the square
   *
   * @param view - The field
   * @returns The square
   */
  toDOM(view: EditorView): HTMLElement {
    const swatch = document.createElement("button");
    const fill = document.createElement("span");

    swatch.type = "button";
    swatch.tabIndex = -1;
    swatch.className = "cm-swatch bg-checker";
    swatch.title = t("sheet.pickThisColorOrPress", { key: getAltName() });
    swatch.setAttribute("aria-label", t("sheet.pickThisColor"));
    fill.style.backgroundColor = toCssColor(this.color);
    swatch.append(fill);
    swatch.addEventListener("mousedown", event => event.preventDefault());
    swatch.addEventListener("click", () => this.onPick(view, swatch));

    return swatch;
  }

  /**
   * @description
   * Keep the field from taking a press on the square for one on the text
   *
   * @returns True, always
   */
  override ignoreEvent(): boolean {
    return true;
  }
}

/**
 * @description
 * The mark of the lines of a rule whose TextDraw is selected
 */
const PICKED_LINE = Decoration.line({ class: "cm-picked" });

/**
 * @description
 * The pieces of the text that a line that goes on under itself can be broken in. A name such as text-size stays whole.
 */
const BREAKING: ReadonlySet<string> = new Set([ECodeTone.COMMENT, ECodeTone.STRING]);

/**
 * @description
 * Make the look of each kind of piece of the text
 *
 * @param isWhole - Whether no line is broken in the middle of one, unless it is a kind every line can be broken in
 * @returns The looks
 */
function createTones(isWhole: boolean): Readonly<Record<TCodeTone, Decoration>> {
  return Object.fromEntries(Object.entries(CODE_COLORS)
    .map(([tone, name]) => [tone, Decoration.mark({ class: isWhole && !BREAKING.has(tone) ? `${name} whitespace-nowrap` : name })])) as Record<TCodeTone, Decoration>;
}

/**
 * @description
 * The look of each kind of piece of the text
 */
const TONES = createTones(true);

/**
 * @description
 * The look of a piece that is as long as a line of a narrow panel, as the name of a palette or what is written with that can be.
 * It is broken where it has to be: kept whole it would make the text wider than the panel, and every other line with it.
 */
const LONG_TONES = createTones(false);

/**
 * @description
 * How long a line has to be for it to be looked at whether it may go on under itself, in characters.
 * No panel is so narrow that a shorter one does.
 */
const WRAPPED_LENGTH = 24;

/**
 * @description
 * How much further than the line itself a line that goes on under itself is indented there, in characters
 */
const WRAPPED_INDENT = 4;

/**
 * @description
 * Have a line that is too long for the panel go on under itself further in than it starts, so that it does not look like another line
 *
 * @param line - The line
 * @param line.from - Where it starts
 * @param line.text - What it holds
 * @returns What it is styled with, or null for a line that is short enough
 */
function hang(line: { readonly from: number; readonly text: string }): TNullable<Range<Decoration>> {
  const indent = /^[ \t]*/.exec(line.text)?.[0].length ?? 0;
  const by = indent + WRAPPED_INDENT;

  return line.text.length < WRAPPED_LENGTH ? null : Decoration.line({ attributes: { style: `padding-left:calc(6px + ${by}ch);text-indent:-${by}ch` } }).range(line.from);
}

/**
 * @description
 * Color the lines that show, put a square before each color that is written in them, and mark the rules of what is selected.
 * Alt+Enter opens the picker for a color of the line the caret is on, whose square the keyboard does not stop at.
 * Only what shows is looked at, so a text of 40,000 lines is as quick to scroll and to type in as one of 40.
 *
 * @param onPick - Opens the picker for a color of the text
 * @returns The extension
 */
export function createColors(onPick: (view: EditorView, spot: ISheetColorSpot, element: HTMLElement) => void): Extension {
  const pick = (view: EditorView, element: HTMLElement): void => {
    const start = view.posAtDOM(element);
    const line = view.state.doc.lineAt(start);
    const { colors } = highlightSheet(line.text, 0, line.length, []);
    const spot = colors.find(color => line.from + color.start === start);

    if (spot !== undefined) {
      onPick(view, { ...spot, start: line.from + spot.start, end: line.from + spot.end }, element);
    }
  };

  /**
   * @description
   * Open the picker for a color of the line the caret is on, from the keyboard: the last one before the caret, or else the first of the line
   *
   * @param view - The field
   * @returns True if the line has a color, false to leave the key to others
   */
  const pickAtCaret = (view: EditorView): boolean => {
    const { doc, selection } = view.state;
    const line = doc.lineAt(selection.main.head);
    const swatches = [...view.contentDOM.querySelectorAll<HTMLElement>(".cm-swatch")].filter(swatch => doc.lineAt(view.posAtDOM(swatch)).number === line.number);
    const swatch = swatches.findLast(candidate => view.posAtDOM(candidate) <= selection.main.head) ?? swatches[0];

    if (swatch !== undefined) {
      pick(view, swatch);
    }

    return swatch !== undefined;
  };

  /**
   * @description
   * Work out the look of the lines that show
   *
   * @param view - The field
   * @returns The colors and the squares
   */
  const build = (view: EditorView): DecorationSet => {
    const { doc } = view.state;
    const ranges: Array<Range<Decoration>> = [];

    for (const { from, to } of view.visibleRanges) {
      const [start, end] = [doc.lineAt(from).from, doc.lineAt(to).to];
      const comments = view.state.field(commentsField);

      // What the lines need of the text is no more than the lines, or the comment they are in the middle of.
      const [low, high] = [comments.find(comment => comment.start < start && comment.end > start)?.start ?? start, comments.find(comment => comment.start < end && comment.end > end)?.end ?? end];
      const { colors, spans } = highlightSheet(view.state.sliceDoc(low, high), 0, high - low, comments.map(comment => ({ start: comment.start - low, end: comment.end - low })));

      for (const { start: head, end: tail, tone } of spans) {
        ranges.push((tail - head < WRAPPED_LENGTH ? TONES : LONG_TONES)[tone].range(low + head, low + tail));
      }

      for (let place = start; place <= end;) {
        const line = doc.lineAt(place);
        const hung = hang(line);

        if (hung !== null) {
          ranges.push(hung);
        }

        place = line.to + 1;
      }

      for (const { start: place, color } of colors) {
        ranges.push(Decoration.widget({ widget: new Swatch(color, pick), side: -1 }).range(low + place));
      }
    }

    return Decoration.set(ranges, true);
  };

  /**
   * @description
   * Mark the lines of the rules whose TextDraws are selected, of those that show
   *
   * @param view - The field
   * @param before - The marks there were, which stand while the text was not read since it was typed on
   * @returns The marks
   */
  const mark = (view: EditorView, before: DecorationSet): DecorationSet => {
    const { doc } = view.state;
    const [reading, picked] = [view.state.field(readingField), view.state.field(pickedField)];

    if (reading === null || picked.size === 0) {
      return picked.size === 0 ? Decoration.none : before;
    }

    const lines = new Set<number>();

    for (const { from, to } of view.visibleRanges) {
      for (const rule of reading.rules.slice(Math.max(0, findFrom(reading.rules, from) - 1), findFrom(reading.rules, to + 1))) {
        if (picked.has(rule.id) && rule.end >= from) {
          const last = doc.lineAt(Math.min(rule.end, to, doc.length)).number;

          for (let line = doc.lineAt(Math.max(rule.start, from)).number; line <= last; line++) {
            lines.add(doc.line(line).from);
          }
        }
      }
    }

    return Decoration.set([...lines].map(line => PICKED_LINE.range(line)), true);
  };

  return [keymap.of([{ key: "Alt-Enter", run: pickAtCaret }]), ViewPlugin.define((view) => {
    const plugin = {
      colors: build(view),
      picked: mark(view, Decoration.none),
      update(update: ViewUpdate): void {
        const isRead = update.startState.field(readingField) !== update.state.field(readingField) || update.startState.field(pickedField) !== update.state.field(pickedField);

        if (update.docChanged || update.viewportChanged) {
          plugin.colors = build(update.view);
        }

        if (isRead || update.docChanged || update.viewportChanged) {
          plugin.picked = mark(update.view, plugin.picked.map(update.changes));
        }
      },
    };

    return plugin;
  }, {
    provide: plugin => [
      EditorView.decorations.of(view => view.plugin(plugin)?.colors ?? Decoration.none),
      EditorView.decorations.of(view => view.plugin(plugin)?.picked ?? Decoration.none),
    ],
  })];
}
