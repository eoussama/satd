import type { TNullable } from "@eoussama/core";
import type { ISheetRange, ISheetToken } from "@satd/dsl";

import type { TCodeTone } from "../enums/code-tone.enum.ts";
import type { ICodeSpan } from "../types/code.type.ts";
import type { ISheetColorSpot, ISheetLook } from "../types/sheet.type.ts";

import { ESheetPropertyKind, ESheetTokenKind, findColorName, findSheetProperty, tokenizeSheet } from "@satd/dsl";
import { ECodeTone } from "../enums/code-tone.enum.ts";



/**
 * @description
 * What a piece of the text is as far as its color goes, for the kinds that are always the same.
 * A word depends on what stands around it, and a mark such as a brace has no color of its own.
 */
const TONES: Readonly<Partial<Record<ISheetToken["kind"], TCodeTone>>> = {
  [ESheetTokenKind.AT_WORD]: ECodeTone.KEYWORD,
  [ESheetTokenKind.VARIABLE]: ECodeTone.KEYWORD,
  [ESheetTokenKind.NUMBER]: ECodeTone.NUMBER,
  [ESheetTokenKind.COLOR]: ECodeTone.NUMBER,
  [ESheetTokenKind.TEXT]: ECodeTone.STRING,
  [ESheetTokenKind.COMMENT]: ECodeTone.COMMENT,
};

/**
 * @description
 * What can hide the start of a comment, and a comment that is closed: a comment that ends with its line, a text, and the comment itself
 */
const COMMENTS = /\/\/[^\n]*|"(?:\\.|[^"\\\n])*|'[^'\n]*|\/\*[\s\S]*?\*\//g;

/**
 * @description
 * Find the comments that go on over the end of a line. Everything else in the text ends with its line,
 * so with these known any lines can be colored without the ones before them.
 *
 * @param source - The text
 * @returns Where each stands, in the order of the text
 */
export function findLongComments(source: string): Array<ISheetRange> {
  const comments: Array<ISheetRange> = [];

  // Most texts have no such comment, and looking for one is sooner done than looking at everything.
  if (!source.includes("*/")) {
    return comments;
  }

  for (const { 0: text, index } of source.matchAll(COMMENTS)) {
    if (text.startsWith("/*") && text.includes("\n")) {
      comments.push({ start: index, end: index + text.length });
    }
  }

  return comments;
}

/**
 * @description
 * Tell what some lines of the text look like, by the pieces the package takes the text apart into
 *
 * @param source - The text
 * @param start - Where the first of the lines starts
 * @param end - Where the last of them ends
 * @param comments - The comments that go on over the end of a line
 * @returns The colors of the lines, and the colors that are written there
 */
export function highlightSheet(source: string, start: number, end: number, comments: ReadonlyArray<ISheetRange>): ISheetLook {
  const isAt = (offset: number) => (comment: ISheetRange): boolean => comment.start < offset && comment.end > offset;
  const from = comments.find(isAt(start))?.start ?? start;
  const { tokens } = tokenizeSheet(source.slice(from, comments.find(isAt(end))?.end ?? end));
  const spans: Array<ICodeSpan> = [];
  const colors: Array<ISheetColorSpot> = [];
  let takesColor = false;

  for (const [index, token] of tokens.entries()) {
    const text = source.slice(from + token.start, from + token.end);
    const after = tokens.slice(index + 1, index + 4).find(other => other.kind !== ESheetTokenKind.COMMENT);
    const next = after === undefined || after.breaks ? "" : source.charAt(from + after.start);
    const isWord = token.kind === ESheetTokenKind.WORD;
    const isNamed = next === ":" && (isWord || token.kind === ESheetTokenKind.VARIABLE);
    let tone: TNullable<TCodeTone> = TONES[token.kind] ?? null;

    if (token.breaks || isNamed) {
      const kind = isWord ? findSheetProperty(text)?.kind : null;

      takesColor = isNamed && (kind === null || kind === ESheetPropertyKind.COLOR || kind === ESheetPropertyKind.SETTINGS);
    }

    if (next === "{" && (isWord || token.kind === ESheetTokenKind.TEXT)) {
      tone = ECodeTone.TAG;
    }
    else if (isWord) {
      tone = isNamed ? ECodeTone.FUNCTION : ECodeTone.CONSTANT;
    }

    const color = token.kind === ESheetTokenKind.COLOR ? Number(token.value) : isWord && takesColor && !isNamed ? findColorName(text) : null;

    if (color !== null) {
      colors.push({ start: from + token.start, end: from + token.end, color });
    }

    if (tone !== null) {
      spans.push({ start: from + token.start, end: from + token.end, tone });
    }
  }

  return { spans, colors };
}
