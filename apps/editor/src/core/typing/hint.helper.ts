import type { TNullable } from "@eoussama/core";

import type { ITypingHint } from "../types/state/typing-state.type.ts";
import type { ITyped, ITypedCode } from "../types/typing.type.ts";

import { ETokenKind } from "@satd/layout";
import { EKeyAction, MAX_KEY_TOKEN_TEXT_LENGTH, MAX_TEXT_LENGTH } from "@satd/model";
import { showCharacter } from "../character/describe.helper.ts";
import { countSentBytes } from "../textdraw/sent.helper.ts";
import { findBeside } from "./move.helper.ts";



/*
 * What the status bar says while a text is typed on the canvas: what the code at the caret does, or what is wrong with the text, for somebody who has never heard of either.
 * Each is a whole sentence, and none is put together out of pieces.
 */

/**
 * @description
 * What is said while there is nothing else to say
 */
const USUAL: ITypingHint = { first: "Type the text.", more: "Enter for a new line, Esc when you are done." };

/**
 * @description
 * What there is to do with a code at the caret
 */
const TAKE_OUT = "Backspace selects it, and takes it out when pressed again.";

/**
 * @description
 * What each color does, by the small letter of its code
 */
const COLORS: Readonly<Record<string, (code: string) => string>> = {
  r: code => `${code} makes what comes after it red.`,
  g: code => `${code} makes what comes after it green.`,
  b: code => `${code} makes what comes after it blue.`,
  y: code => `${code} makes what comes after it yellow.`,
  p: code => `${code} makes what comes after it purple.`,
  w: code => `${code} makes what comes after it white.`,
  s: code => `${code} makes what comes after it white.`,
  l: code => `${code} makes what comes after it black.`,
};

/**
 * @description
 * A token that stands for a key, and the one that names the action after it
 */
const KEY_TOKEN = /^~k~(?:~([^~]*)~)?$/;

/**
 * @description
 * The names of the actions the game shows the key of
 */
const ACTIONS: ReadonlyArray<string> = Object.values(EKeyAction);

/**
 * @description
 * Say what a button token shows, which is a key of the player's where it is the token for one
 *
 * @param code - The code, as it is written
 * @returns What it does
 */
function describeButton(code: string): string {
  const match = KEY_TOKEN.exec(code);
  const action = match?.[1];

  if (match === null) {
    return `${code} shows a button.`;
  }

  if (action === undefined) {
    return `${code} shows a key once the name of an action follows it, such as ~PED_JUMPING~.`;
  }

  return ACTIONS.includes(action) ? `${code} shows the key the player has for it.` : `${code} names no action of the game, so no key shows for it.`;
}

/**
 * @description
 * Say what a code does
 *
 * @param code - The code
 * @param written - The same, as it is written
 * @returns What it does
 */
function describeCode(code: ITypedCode, written: string): string {
  switch (code.kind) {
    case null:
      return `The game has no ${showCharacter(written)} and leaves it out.`;

    case ETokenKind.COLOR:
      return COLORS[written.charAt(1).toLowerCase()]?.(written) ?? `${written} gives what comes after it another color.`;

    case ETokenKind.LIGHTER:
      return `${written} makes what comes after it lighter.`;

    case ETokenKind.BUTTON:
      return describeButton(written);

    case ETokenKind.NEW_LINE:
      return `${written} begins a new line.`;

    default:
      return `${written} does nothing in the game.`;
  }
}

/**
 * @description
 * Find the code that something is said of: the one that is selected by itself, or the one the caret is at, before which the one it has just gone over comes
 *
 * @param typed - What is typed
 * @returns The code, or null when none is there
 */
function findCode(typed: ITyped): TNullable<ITypedCode> {
  const { codes, end, start } = typed;
  const near = codes.filter(({ isBreak }) => !isBreak);

  return start === end ? findBeside(near, start, -1) ?? findBeside(near, start, 1) : near.find(code => code.start === start && code.end === end) ?? null;
}

/**
 * @description
 * Say what is wrong with a text that is typed, which the game would show otherwise than it is shown meanwhile
 *
 * @param typed - What is typed
 * @returns What is wrong, or null when nothing is
 */
function describeMistake(typed: ITyped): TNullable<ITypingHint> {
  const { codes, end, open, start, text } = typed;
  const length = countSentBytes(text);

  // With something selected, as all of it is at first, nobody is in the middle of a code.
  if (open !== null && start === end) {
    return { first: `${text.slice(...open)} is a code once another ~ ends it.`, more: "A color, a button or a key of the game." };
  }

  if (open !== null || codes.some(({ isStray }) => isStray)) {
    return { first: "A ~ begins a code and needs another to end it.", more: "The game shows an error in place of the text until it has one." };
  }

  if (length > MAX_TEXT_LENGTH) {
    return { first: `The game takes ${MAX_TEXT_LENGTH} characters, and this has ${length}.`, more: "It shows nothing of a longer text." };
  }

  if (length > MAX_KEY_TOKEN_TEXT_LENGTH && codes.some(({ start }) => /^~k/i.test(text.slice(start, start + 2)))) {
    return { first: `With a key in it the game takes ${MAX_KEY_TOKEN_TEXT_LENGTH} characters, and this has ${length}.`, more: "It shows an error in place of a longer text." };
  }

  return text.startsWith("*") ? { first: "The game shows nothing of a text that begins with *.", more: "Put something before it." } : null;
}

/**
 * @description
 * Say what there is to know while a text is typed on the canvas. What is wrong comes before what is at the caret.
 *
 * @param typed - What is typed
 * @returns What to say
 */
export function describeTyping(typed: ITyped): ITypingHint {
  const mistake = describeMistake(typed);
  const code = mistake === null ? findCode(typed) : null;

  return mistake ?? (code === null ? USUAL : { first: describeCode(code, typed.text.slice(code.start, code.end)), more: TAKE_OUT });
}
