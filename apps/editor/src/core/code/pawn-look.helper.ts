import type { Text } from "@codemirror/state";
import type { DecorationSet, ViewUpdate } from "@codemirror/view";
import type { TNullable } from "@eoussama/core";
import type { TSeverity } from "@satd/model";

import { Decoration, GutterMarker, ViewPlugin } from "@codemirror/view";
import { tokenize } from "@satd/pawn";
import { CODE_COLORS, CODE_LINE_HEIGHT } from "../consts/code.const.ts";
import { highlightPawn } from "./highlight.helper.ts";



/*
 * What Pawn code looks like in a field of code, whether it is typed there or only read: its colors, and the marks beside its lines.
 */

/**
 * @description
 * A mark beside a line: the icon of how much it matters, which says what there is to say once the pointer rests on it
 */
export class LineMark extends GutterMarker {
  /**
   * @description
   * How much it matters, or null for what is only good to know
   */
  private readonly severity: TNullable<TSeverity>;

  /**
   * @description
   * What there is to say
   */
  private readonly title: string;

  /**
   * @description
   * Draws the icon
   */
  private readonly draw: (severity: TNullable<TSeverity>) => Node;

  /**
   * @description
   * Make the mark of a line
   *
   * @param severity - How much it matters, or null for what is only good to know
   * @param title - What there is to say
   * @param draw - Draws the icon
   */
  constructor(severity: TNullable<TSeverity>, title: string, draw: (severity: TNullable<TSeverity>) => Node) {
    super();
    this.severity = severity;
    this.title = title;
    this.draw = draw;
  }

  /**
   * @description
   * Check if another mark looks the same and says the same
   *
   * @param other - The other mark
   * @returns True if it does, false otherwise
   */
  override eq(other: LineMark): boolean {
    return other.severity === this.severity && other.title === this.title;
  }

  /**
   * @description
   * Make the mark
   *
   * @returns The element
   */
  override toDOM(): HTMLElement {
    const mark = document.createElement("span");

    mark.dataset.slot = "code-mark";
    mark.className = "flex items-center";
    mark.style.height = `${CODE_LINE_HEIGHT}px`;
    mark.title = this.title;
    mark.append(this.draw(this.severity));

    return mark;
  }
}

/**
 * @description
 * The look of each kind of piece of code
 */
const TONES = new Map(Object.entries(CODE_COLORS).map(([tone, name]) => [tone, Decoration.mark({ class: name })]));

/**
 * @description
 * Check if a line starts in the middle of a comment. The lines before it are looked through from the nearest back,
 * up to one that opens a comment or ends one.
 *
 * @param doc - The code
 * @param start - Where the line starts
 * @returns True if it does, false otherwise
 */
function isInComment(doc: Text, start: number): boolean {
  const lines = doc.iterRange(start, 0);

  while (!lines.next().done) {
    const [opened, closed] = [lines.value.lastIndexOf("/*"), lines.value.lastIndexOf("*/")];

    if (opened !== -1 || closed !== -1) {
      return opened > closed && !lines.value.slice(0, opened).includes("//");
    }
  }

  return false;
}

/**
 * @description
 * Color the lines that show, and those alone: a gamemode of 40,000 lines is as quick to type in as a few lines are
 */
export const PAWN_COLORS = ViewPlugin.define((view) => {
  const build = (): DecorationSet => {
    const { doc } = view.state;

    return Decoration.set(view.visibleRanges.flatMap(({ from, to }) => {
      const [start, end] = [doc.lineAt(from).from, doc.lineAt(to).to];
      // The opening of the comment the lines are in the middle of stands before them, and is put back for them to be read right.
      const opening = isInComment(doc, start) ? "/*" : "";
      const text = `${opening}${doc.sliceString(start, end)}`;

      return highlightPawn(tokenize(text)).flatMap((span) => {
        const [head, tail] = [Math.max(start, start + span.start - opening.length), start + span.end - opening.length];
        const tone = TONES.get(span.tone);

        return tone === undefined || tail <= head ? [] : [tone.range(head, tail)];
      });
    }), true);
  };

  const plugin = {
    colors: build(),
    update(update: ViewUpdate): void {
      if (update.docChanged || update.viewportChanged) {
        plugin.colors = build();
      }
    },
  };

  return plugin;
}, { decorations: plugin => plugin.colors });
