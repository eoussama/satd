import type { TNullable } from "@eoussama/core";

import type { ITypingHint } from "../types/state/typing-state.type.ts";
import type { ITyped, ITypedCode } from "../types/typing.type.ts";

import { t } from "@satd/language";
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
const USUAL: ITypingHint = { first: t("typing.typeTheText"), more: t("typing.enterForANewLineEscWhen") };

/**
 * @description
 * What there is to do with a code at the caret
 */
const TAKE_OUT = t("typing.backspaceSelectsItAndTakesItOut");

/**
 * @description
 * What each color does, by the small letter of its code
 */
const COLORS: Readonly<Record<string, (code: string) => string>> = {
  r: code => t("typing.codeMakesWhatComesAfterItRed", { code }),
  g: code => t("typing.codeMakesWhatComesAfterItGreen", { code }),
  b: code => t("typing.codeMakesWhatComesAfterItBlue", { code }),
  y: code => t("typing.codeMakesWhatComesAfterItYellow", { code }),
  p: code => t("typing.codeMakesWhatComesAfterItPurple", { code }),
  w: code => t("typing.codeMakesWhatComesAfterItWhite", { code }),
  s: code => t("typing.codeMakesWhatComesAfterItWhite", { code }),
  l: code => t("typing.codeMakesWhatComesAfterItBlack", { code }),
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
    return t("typing.codeShowsAButton", { code });
  }

  if (action === undefined) {
    return t("typing.codeShowsAKeyOnceTheName", { code });
  }

  return ACTIONS.includes(action) ? t("typing.codeShowsTheKeyThePlayerHas", { code }) : t("typing.codeNamesNoActionOfTheGame", { code });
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
      return t("typing.theGameHasNoWrittenAndLeaves", { written: showCharacter(written) });

    case ETokenKind.COLOR:
      return COLORS[written.charAt(1).toLowerCase()]?.(written) ?? t("typing.writtenGivesWhatComesAfterItAnother", { written });

    case ETokenKind.LIGHTER:
      return t("typing.writtenMakesWhatComesAfterItLighter", { written });

    case ETokenKind.BUTTON:
      return describeButton(written);

    case ETokenKind.NEW_LINE:
      return t("typing.writtenBeginsANewLine", { written });

    default:
      return t("typing.writtenDoesNothingInTheGame", { written });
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
    return { first: t("typing.codeIsACodeOnceAnotherEnds", { code: text.slice(...open) }), more: t("typing.aColorAButtonOrAKey") };
  }

  if (open !== null || codes.some(({ isStray }) => isStray)) {
    return { first: t("common.aBeginsACodeAndNeedsAnotherTo"), more: t("typing.theGameShowsAnErrorInPlace") };
  }

  if (length > MAX_TEXT_LENGTH) {
    return { first: t("typing.theGameTakesMaxtextlengthCharactersAndThis", { maxTextLength: MAX_TEXT_LENGTH, length }), more: t("typing.itShowsNothingOfALongerText") };
  }

  if (length > MAX_KEY_TOKEN_TEXT_LENGTH && codes.some(({ start }) => /^~k/i.test(text.slice(start, start + 2)))) {
    return { first: t("typing.withAKeyInItTheGame", { maxKeyTokenTextLength: MAX_KEY_TOKEN_TEXT_LENGTH, length }), more: t("typing.itShowsAnErrorInPlaceOf") };
  }

  return text.startsWith("*") ? { first: t("typing.theGameShowsNothingOfAText"), more: t("typing.putSomethingBeforeIt") } : null;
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
