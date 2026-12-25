import type { TNullable } from "@eoussama/core";

import type { TIssueCode, TSeverity } from "../enums/index.ts";
import type { IDocument, IIssue, ITextDraw } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";

import {
  MAX_GLOBAL_TEXTDRAWS,
  MAX_KEY_TOKEN_TEXT_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PLAYER_TEXTDRAWS,
  MAX_SPRITE_LIBRARY_LENGTH,
  MAX_SPRITE_TEXT_LENGTH,
  MAX_TEXT_LENGTH,
  MAX_TEXTURES,
  MAX_TILDE_CODE_LENGTH,
} from "../consts/index.ts";
import { EAlignment, EIssueCode, EKeyAction, EScope, ESeverity } from "../enums/index.ts";
import { isPreviewFont, isSpriteFont, isTextFont } from "./font.helper.ts";
import { isVariableName } from "./name.helper.ts";
import { splitSpriteText } from "./sprite.helper.ts";



/**
 * @description
 * How much each issue matters
 */
const SEVERITIES: Record<TIssueCode, TSeverity> = {
  [EIssueCode.TEXT_TOO_LONG]: ESeverity.ERROR,
  [EIssueCode.UNMATCHED_TILDE]: ESeverity.ERROR,
  [EIssueCode.TILDE_CODE_TOO_LONG]: ESeverity.ERROR,
  [EIssueCode.KEY_TOKEN_IN_LONG_TEXT]: ESeverity.ERROR,
  [EIssueCode.UNKNOWN_KEY_ACTION]: ESeverity.ERROR,
  [EIssueCode.NEW_LINE_TOKEN_TOO_LONG]: ESeverity.WARNING,
  [EIssueCode.BUTTON_TOKEN_TOO_LONG]: ESeverity.WARNING,
  [EIssueCode.EMPTY_TEXT]: ESeverity.ERROR,
  [EIssueCode.LEADING_ASTERISK]: ESeverity.ERROR,
  [EIssueCode.EMBEDDED_COLOR]: ESeverity.WARNING,
  [EIssueCode.SPRITE_WITHOUT_COLON]: ESeverity.ERROR,
  [EIssueCode.SPRITE_TEXT_TOO_LONG]: ESeverity.ERROR,
  [EIssueCode.SPRITE_WITH_SLASH]: ESeverity.ERROR,
  [EIssueCode.SPRITE_LIBRARY_TOO_LONG]: ESeverity.WARNING,
  [EIssueCode.NOT_CLICKABLE]: ESeverity.WARNING,
  [EIssueCode.NON_FINITE_NUMBER]: ESeverity.ERROR,
  [EIssueCode.INVALID_COLOR]: ESeverity.ERROR,
  [EIssueCode.NUMBER_OUT_OF_RANGE]: ESeverity.WARNING,
  [EIssueCode.DUPLICATE_ID]: ESeverity.ERROR,
  [EIssueCode.INVALID_NAME]: ESeverity.ERROR,
  [EIssueCode.DUPLICATE_NAME]: ESeverity.ERROR,
  [EIssueCode.TOO_MANY_GLOBAL_TEXTDRAWS]: ESeverity.ERROR,
  [EIssueCode.TOO_MANY_PLAYER_TEXTDRAWS]: ESeverity.ERROR,
  [EIssueCode.TOO_MANY_TEXTURES]: ESeverity.WARNING,
};

/**
 * @description
 * The three characters the game looks for to put the name of a key in a text: a tilde, a small k and a tilde
 */
const KEY_TOKEN = "~k~";

/**
 * @description
 * How many characters the game steps over when it finds a key token: the token's own three,
 * and one more it takes for the tilde that opens the name of the action, without looking at it
 */
const KEY_TOKEN_STEP = 4;

/**
 * @description
 * The names of the actions a key token can name
 */
const KEY_ACTIONS: ReadonlyArray<string> = Object.values(EKeyAction);

/**
 * @description
 * What stands in for the name of a key, which is each player's own:
 * one character that is no tilde and that the game tells no token by
 */
const KEY_NAME = "?";

/**
 * @description
 * What a pair of tildes holds when it is a new line token written longer than three bytes:
 * an n, small or capital, and at least one more character
 */
const LONG_NEW_LINE_CODE = /^n./is;

/**
 * @description
 * What a pair of tildes holds when it is a button token written longer than three bytes:
 * a letter or a sign the game draws a button for, the letters in either case, and at least one more character.
 * The k is one of them: a token that starts with it and was not taken for a key token draws the L1 button.
 * See "The tokens" in docs/rendering/tokens.md.
 */
const LONG_BUTTON_CODE = /^[<>acdjkmoqtuvx]./is;

/**
 * @description
 * What a pair of tildes holds as it is written, and how many of its characters stand before the first name of a key
 * the game puts in it: none when the name comes first, and null when no name lands in the pair
 */
type TKeyedCode = readonly [held: string, before: TNullable<number>];

/**
 * @description
 * A number of a TextDraw, after what a message calls it
 */
type TNumber = readonly [label: string, value: number];

/**
 * @description
 * Make an issue, which matters as much as its rule does
 *
 * @param textdrawId - The id of the TextDraw the issue is with, or null when it is with the document as a whole
 * @param code - The rule the issue breaks
 * @param message - What is wrong and what comes of it
 * @returns The issue
 */
function toIssue(textdrawId: TNullable<string>, code: TIssueCode, message: string): IIssue {
  return { code, severity: SEVERITIES[code], textdrawId, message };
}

/**
 * @description
 * List what stands between each pair of tildes of a text, the way the game pairs them:
 * the first tilde opens a pair, the next closes it, and so on.
 * What follows a tilde that nothing closes is listed last.
 *
 * @param text - The text
 * @returns What each pair holds, in the order the pairs come
 */
function findCodes(text: string): Array<string> {
  return text.split("~").filter((_, index) => index % 2 === 1);
}

/**
 * @description
 * Check if a text holds what the client takes for a key token:
 * a pair of tildes whose first character is a k, small or capital
 *
 * @param text - The text
 * @returns True if the client finds a key token in the text, false otherwise
 */
function hasKeyToken(text: string): boolean {
  return findCodes(text).some(code => /^k/i.test(code));
}

/**
 * @description
 * Check the tildes of a text the way the game reads them: the first opens a pair, the next closes it, and so on.
 * A pair left open counts as unmatched only, however long it runs.
 * A key token is looked for only when the tildes are right: the game replaces a text whose tildes are wrong
 * before it looks for one, so that text never shows the error a key token brings.
 *
 * @param textdrawId - The id of the TextDraw the text belongs to
 * @param text - The text to check
 * @returns The issues with the tildes of the text
 */
function validateTildes(textdrawId: string, text: string): Array<IIssue> {
  const codes = findCodes(text);
  const isUnmatched = text.split("~").length % 2 === 0;
  const pairs = isUnmatched ? codes.slice(0, -1) : codes;
  const issues: Array<IIssue> = [];

  if (isUnmatched) {
    issues.push(toIssue(textdrawId, EIssueCode.UNMATCHED_TILDE, "The text has an odd number of tildes. The game shows \"Error: unmatched tilde\" in its place."));
  }

  if (pairs.some(pair => pair.length > MAX_TILDE_CODE_LENGTH)) {
    issues.push(toIssue(textdrawId, EIssueCode.TILDE_CODE_TOO_LONG, `A pair of tildes holds more than ${MAX_TILDE_CODE_LENGTH} characters. The game shows "Error: unmatched tilde" in place of the text.`));
  }

  if (issues.length === 0 && text.length > MAX_KEY_TOKEN_TEXT_LENGTH && hasKeyToken(text)) {
    issues.push(toIssue(textdrawId, EIssueCode.KEY_TOKEN_IN_LONG_TEXT, `The text holds a key token and is longer than ${MAX_KEY_TOKEN_TEXT_LENGTH} bytes. The game shows "Error: can't use k-codes in long string" in its place.`));
  }

  return issues;
}

/**
 * @description
 * Take the key tokens out of a text, the way the game does when it puts the names of keys in their place.
 * It looks for a tilde, a small k and a tilde wherever they stand, and steps over them and over the character
 * that follows. If the name of an action it knows comes next, closed by a tilde, it steps over that too,
 * and puts the name of the action's key there. If not, it leaves the rest of the text as it is.
 * The name of a key is each player's own, so the text is given in the pieces the names go between.
 * See "Key names" in docs/rendering/tokens.md.
 *
 * @param text - The text
 * @returns What the game leaves of the text, cut where it puts the name of a key, and how many key tokens named no action
 */
function splitAtKeyTokens(text: string): readonly [pieces: Array<string>, unnamed: number] {
  const pieces: Array<string> = [];
  let piece = "";
  let unnamed = 0;
  let place = 0;

  while (place < text.length) {
    if (text.startsWith(KEY_TOKEN, place)) {
      const start = place + KEY_TOKEN_STEP;
      const action = KEY_ACTIONS.find(known => text.startsWith(`${known}~`, start));

      if (isNil(action)) {
        unnamed += 1;
        place = start;
      }
      else {
        pieces.push(piece);
        piece = "";
        place = start + action.length + 1;
      }
    }
    else {
      piece += text.charAt(place);
      place += 1;
    }
  }

  return [[...pieces, piece], unnamed];
}

/**
 * @description
 * List what stands between each pair of tildes of a text the game puts the names of keys in,
 * and where in each pair the first of those names lands.
 * A pair that nothing closes is not listed.
 *
 * @param pieces - What the game leaves of the text, cut where it puts the name of a key
 * @returns What each pair holds without the names, with how much of it comes before the first name, in the order the pairs come
 */
function findKeyedCodes(pieces: ReadonlyArray<string>): Array<TKeyedCode> {
  const codes: Array<TKeyedCode> = [];
  let held: TNullable<string> = null;
  let before: TNullable<number> = null;

  pieces.forEach((piece, index) => {
    // The name of a key goes in front of every piece but the first, and lands in the pair that is open there.
    if (index > 0 && isDefined(held)) {
      before ??= held.length;
    }

    for (const character of piece) {
      if (character !== "~") {
        held = isNil(held) ? held : `${held}${character}`;
      }
      else if (isNil(held)) {
        held = "";
        before = null;
      }
      else {
        codes.push([held, before]);
        held = null;
      }
    }
  });

  return codes;
}

/**
 * @description
 * Tell how a text comes to hold a token that is longer than three bytes, if it holds one:
 * it is written so, or it is the name of a key the game puts in it that makes it so.
 * A token is written so when it is longer without the name of a key too.
 * A token the name of a key comes first in is neither: the first character of that name decides what it is,
 * so whatever is written after the name does not make it a token of this kind.
 *
 * @param kind - What a pair of tildes holds when it is such a token
 * @param codes - What each pair of tildes of the text holds, and where the name of a key lands in it
 * @param token - What a message calls the token
 * @param length - What a message calls the length the token should have
 * @returns The sentence that says how, or null if the text holds no such token
 */
function describeLongToken(kind: RegExp, codes: ReadonlyArray<TKeyedCode>, token: string, length: string): TNullable<string> {
  const judged = codes.filter(([, before]) => before !== 0);

  if (judged.some(([held]) => kind.test(held))) {
    return `A ${token} token is written longer than ${length}.`;
  }

  return judged.some(([held, before]) => isDefined(before) && kind.test(`${held}${KEY_NAME}`))
    ? `The game puts the name of a key in a ${token} token, which is longer than ${length} for it.`
    : null;
}

/**
 * @description
 * Check the tokens of a text against what the game makes of them when it prints the text.
 * The client has the game put the names of keys in a text it found a key token in. The game then takes every
 * tilde, small k and tilde for a key token, and one that no name of an action follows is taken out with the
 * character after it: what is left can hold a tilde without its partner, which the game reads past the text for.
 * The font code then reads each token by the character after its opening tilde alone. One that starts with n,
 * in either case, is a new line however it goes on, and the game ends the line as if the token were the three
 * bytes of ~n~. One that starts with the letter or the sign of a button draws that button however it goes on,
 * and where a line wraps at it the game steps back three bytes to take it to the next line: a longer token is cut
 * there, and the tilde that closed it is left without its partner.
 * A token is longer too when the name of a key lands in it, which happens where the tilde that closes it is
 * the first of the three bytes the game takes for a key token. A token the name of a key comes first in is not
 * judged, however long what is written after the name makes it: what it does depends on the first character
 * of that name. That happens where a key token stands right after the tilde that opens a pair, and also where
 * the game took a key token that names no action out of the text and so moved the pairs.
 * A text left with a tilde that has no partner is not read any further here.
 * See "What ~n~ does" and "A button moves to the next line" in docs/rendering/layout.md,
 * and "Key names" in docs/rendering/tokens.md.
 *
 * @param textdrawId - The id of the TextDraw the text belongs to
 * @param text - The text to check, which the client keeps as it is
 * @returns The issues with the tokens of the text
 */
function validateTokens(textdrawId: string, text: string): Array<IIssue> {
  const [pieces, unnamed] = hasKeyToken(text) ? splitAtKeyTokens(text) : [[text], 0];
  const isPaired = pieces.join("").split("~").length % 2 === 1;
  const codes = isPaired ? findKeyedCodes(pieces) : [];
  const newLine = describeLongToken(LONG_NEW_LINE_CODE, codes, "new line", "~n~");
  const button = describeLongToken(LONG_BUTTON_CODE, codes, "button", "three bytes");
  const issues: Array<IIssue> = [];

  if (unnamed > 0) {
    issues.push(toIssue(textdrawId, EIssueCode.UNKNOWN_KEY_ACTION, "A key token is not followed by the name of an action the game knows, between tildes. The game takes the token and the byte after it out of the text, and a tilde left without its partner makes it read past the end of the text."));
  }

  if (isDefined(newLine)) {
    issues.push(toIssue(textdrawId, EIssueCode.NEW_LINE_TOKEN_TOO_LONG, `${newLine} The game takes it to be three bytes long where it ends the line, and cuts the line in the wrong place.`));
  }

  if (isDefined(button)) {
    issues.push(toIssue(textdrawId, EIssueCode.BUTTON_TOKEN_TOO_LONG, `${button} Where a line wraps at it, the game steps back three bytes to take the button to the next line and lands inside the token: the tilde that closed it is left without its partner, which makes the game read past the end of the text.`));
  }

  return issues;
}

/**
 * @description
 * Check the text of a TextDraw against what the server and the game do to a text.
 * How long it is counts for every font, its tildes for every font but the model preview, which draws no text,
 * and the rest for the fonts that draw text. Its tokens are checked only when the client keeps the text:
 * it puts an error message in place of a text whose tildes are wrong, and has the game print that.
 *
 * @param textdraw - The TextDraw to check
 * @returns The issues with the text
 */
function validateText(textdraw: ITextDraw): Array<IIssue> {
  const { font, id, text } = textdraw;
  const tildes = isPreviewFont(font) ? [] : validateTildes(id, text);
  const issues: Array<IIssue> = [];

  if (text.length > MAX_TEXT_LENGTH) {
    issues.push(toIssue(id, EIssueCode.TEXT_TOO_LONG, `The text is ${text.length} bytes long, and ${MAX_TEXT_LENGTH} is the most. open.mp cuts the rest off, and the game shows nothing of a TextDraw it receives with a longer text.`));
  }

  issues.push(...tildes);

  if (!isTextFont(font)) {
    return issues;
  }

  if (tildes.length === 0) {
    issues.push(...validateTokens(id, text));
  }

  if (/^ *$/.test(text)) {
    issues.push(toIssue(id, EIssueCode.EMPTY_TEXT, "The text is empty, or is only spaces, which open.mp strips. The game draws nothing of an empty text, the box included. An underscore draws a blank."));
  }

  if (text.startsWith("*")) {
    issues.push(toIssue(id, EIssueCode.LEADING_ASTERISK, "The text starts with an asterisk, and the game draws nothing of such a text, the box included."));
  }

  if (/\{[\da-f]{6}\}/i.test(text)) {
    issues.push(toIssue(id, EIssueCode.EMBEDDED_COLOR, "The text holds a color written as {RRGGBB}, which does not color a TextDraw. A token such as ~r~ does."));
  }

  return issues;
}

/**
 * @description
 * Check the text of a sprite, which names a texture as library:texture, against what the game loads.
 * A library is too long when the game keeps its dictionary under less than its whole name.
 * Whether the library and the texture exist is not known here.
 *
 * @param textdraw - The TextDraw to check
 * @returns The issues with the sprite, none if the TextDraw is not one
 */
function validateSprite(textdraw: ITextDraw): Array<IIssue> {
  const { font, id, text } = textdraw;
  const name = splitSpriteText(text);
  const issues: Array<IIssue> = [];

  if (!isSpriteFont(font)) {
    return issues;
  }

  if (isNil(name)) {
    issues.push(toIssue(id, EIssueCode.SPRITE_WITHOUT_COLON, "A sprite's text names its texture as library:texture, and this one has no colon. The game loads no texture, and the sprite is not drawn."));
  }

  if (text.length > MAX_SPRITE_TEXT_LENGTH) {
    issues.push(toIssue(id, EIssueCode.SPRITE_TEXT_TOO_LONG, `A sprite's text is ${MAX_SPRITE_TEXT_LENGTH} characters long at most, and this one is ${text.length}. The game loads no texture, and the sprite is not drawn.`));
  }

  if (/[/\\]/.test(text)) {
    issues.push(toIssue(id, EIssueCode.SPRITE_WITH_SLASH, "A sprite's text cannot hold a slash or a backslash. The game loads no texture, and the sprite is not drawn."));
  }

  if (isDefined(name) && name.dictionary !== name.library) {
    issues.push(toIssue(id, EIssueCode.SPRITE_LIBRARY_TOO_LONG, `The game tells sprite libraries apart by their first ${MAX_SPRITE_LIBRARY_LENGTH} characters, and this library's name is longer. Another library that starts the same is the same one to the game.`));
  }

  return issues;
}

/**
 * @description
 * Check that a selectable TextDraw leaves the game something to click.
 * Text aligned to the left is clicked from its x to the x of its text size, which is a place on the canvas and
 * not a width. Text aligned to the right is clicked over as much on the other side of its x, so either one needs
 * a text size that ends past its x. Centered text, a sprite and a model preview are clicked over their text size.
 * Either way a text size of zero or less leaves nothing on the screen to click.
 *
 * @param textdraw - The TextDraw to check
 * @returns The issue with the area a click lands on, none if there is one or the TextDraw is not selectable
 */
function validateClick(textdraw: ITextDraw): Array<IIssue> {
  const { alignment, font, id, position, selectable, textSize } = textdraw;
  const isAnchored = isTextFont(font) && alignment !== EAlignment.CENTER;
  const isClickable = textSize.x > (isAnchored ? Math.max(position.x, 0) : 0) && textSize.y > 0;

  return selectable && !isClickable
    ? [toIssue(id, EIssueCode.NOT_CLICKABLE, "It is selectable, but its text size leaves the game nothing to click.")]
    : [];
}

/**
 * @description
 * Check if a number is finite and still not one of the whole numbers the game or the model keeps for it.
 * A number that is not finite is left to its own rule.
 *
 * @param value - The number to check
 * @param least - The least whole number that is kept
 * @param most - The most whole number that is kept
 * @returns True if the number is finite and is not a whole number from the least to the most, false otherwise
 */
function isOutside(value: number, least: number, most: number): boolean {
  return Number.isFinite(value) && !(Number.isInteger(value) && value >= least && value <= most);
}

/**
 * @description
 * Check the numbers of a TextDraw against what holds them.
 * Pawn and a saved document hold finite numbers only, a color is 32 bits without a sign,
 * and the game keeps the shadow and the outline in 8 bits with a sign,
 * a model preview's model and vehicle colors in 16 bits with a sign.
 *
 * @param textdraw - The TextDraw to check
 * @returns The issues with the numbers
 */
function validateNumbers(textdraw: ITextDraw): Array<IIssue> {
  const { backgroundColor, boxColor, color, id, letterSize, outline, position, preview, shadow, textSize } = textdraw;
  const fractions: Array<TNumber> = [
    ["x of the position", position.x],
    ["y of the position", position.y],
    ["x of the letter size", letterSize.x],
    ["y of the letter size", letterSize.y],
    ["x of the text size", textSize.x],
    ["y of the text size", textSize.y],
    ["x of the preview's rotation", preview.rotation.x],
    ["y of the preview's rotation", preview.rotation.y],
    ["z of the preview's rotation", preview.rotation.z],
    ["zoom of the preview", preview.zoom],
  ];
  const colors: Array<TNumber> = [
    ["color", color],
    ["box color", boxColor],
    ["background color", backgroundColor],
  ];
  const bytes: Array<TNumber> = [
    ["shadow", shadow],
    ["outline", outline],
  ];
  const words: Array<TNumber> = [
    ["model of the preview", preview.model],
    ["first vehicle color", preview.vehicleColors[0]],
    ["second vehicle color", preview.vehicleColors[1]],
  ];

  return [
    ...[...fractions, ...colors, ...bytes, ...words]
      .filter(([, value]) => !Number.isFinite(value))
      .map(([label]) => toIssue(id, EIssueCode.NON_FINITE_NUMBER, `The ${label} is not a finite number.`)),
    ...colors
      .filter(([, value]) => isOutside(value, 0, 0xFFFFFFFF))
      .map(([label, value]) => toIssue(id, EIssueCode.INVALID_COLOR, `The ${label} is ${value}, which is not a whole number from 0 to 0xFFFFFFFF.`)),
    ...bytes
      .filter(([, value]) => isOutside(value, -128, 127))
      .map(([label, value]) => toIssue(id, EIssueCode.NUMBER_OUT_OF_RANGE, `The ${label} is ${value}, and the game keeps a whole number from -128 to 127.`)),
    ...words
      .filter(([, value]) => isOutside(value, -32768, 32767))
      .map(([label, value]) => toIssue(id, EIssueCode.NUMBER_OUT_OF_RANGE, `The ${label} is ${value}, and the game keeps a whole number from -32768 to 32767.`)),
  ];
}

/**
 * @description
 * Check a name against what a Pawn variable can be named, since a TextDraw is exported as the variable its name is
 *
 * @param textdrawId - The id of the TextDraw the name is for
 * @param name - The name to check
 * @returns The issue with the name, none if a Pawn variable can have it
 */
function validateVariableName(textdrawId: string, name: string): Array<IIssue> {
  return isVariableName(name)
    ? []
    : [toIssue(textdrawId, EIssueCode.INVALID_NAME, `${JSON.stringify(name)} is not a name a Pawn variable can have. A name is made of the letters a to z in either case, digits, underscores and at signs. It starts with a letter or an underscore, is ${MAX_NAME_LENGTH} characters long at most, and is neither an underscore alone nor a name Pawn has a use for already, such as new or true.`)];
}

/**
 * @description
 * List what the game, the server or the compiler would refuse, drop or distort in a TextDraw, as far as
 * the TextDraw alone tells: its name first, then its text, and then its numbers.
 * A length in bytes is counted in UTF-16 code units, which is the game's count for every character of its own
 * 8-bit set. Whether a character is in that set is for the fonts to tell.
 *
 * @param textdraw - The TextDraw to check
 * @returns The issues with the TextDraw, none if the game takes it as it is
 */
export function validateTextDraw(textdraw: ITextDraw): Array<IIssue> {
  return [
    ...validateVariableName(textdraw.id, textdraw.name),
    ...validateText(textdraw),
    ...validateSprite(textdraw),
    ...validateClick(textdraw),
    ...validateNumbers(textdraw),
  ];
}

/**
 * @description
 * Check that every TextDraw of a document has an id and a name of its own.
 * The first to have one keeps it, and each one after it that has it too is an issue.
 *
 * @param textdraws - The TextDraws of the document
 * @returns The issues with ids and names that come twice
 */
function validateDuplicates(textdraws: ReadonlyArray<ITextDraw>): Array<IIssue> {
  const ids = new Set<string>();
  const names = new Set<string>();
  const issues: Array<IIssue> = [];

  for (const { id, name } of textdraws) {
    if (ids.has(id)) {
      issues.push(toIssue(id, EIssueCode.DUPLICATE_ID, "A TextDraw before it has the same id, so the editor cannot tell the two apart."));
    }

    if (names.has(name)) {
      issues.push(toIssue(id, EIssueCode.DUPLICATE_NAME, `A TextDraw before it is named ${name} too, so the two would be exported as one Pawn variable.`));
    }

    ids.add(id);
    names.add(name);
  }

  return issues;
}

/**
 * @description
 * Check that a document has no more TextDraws than a server creates, and no more sprites and
 * model previews than the game holds textures for
 *
 * @param textdraws - The TextDraws of the document
 * @returns The issues with how many TextDraws there are
 */
function validateCounts(textdraws: ReadonlyArray<ITextDraw>): Array<IIssue> {
  const globals = textdraws.filter(textdraw => textdraw.scope === EScope.GLOBAL).length;
  const players = textdraws.length - globals;
  const textures = textdraws.filter(textdraw => !isTextFont(textdraw.font)).length;
  const issues: Array<IIssue> = [];

  if (globals > MAX_GLOBAL_TEXTDRAWS) {
    issues.push(toIssue(null, EIssueCode.TOO_MANY_GLOBAL_TEXTDRAWS, `There are ${globals} global TextDraws, and a server creates ${MAX_GLOBAL_TEXTDRAWS} at most.`));
  }

  if (players > MAX_PLAYER_TEXTDRAWS) {
    issues.push(toIssue(null, EIssueCode.TOO_MANY_PLAYER_TEXTDRAWS, `There are ${players} per-player TextDraws, and a server creates ${MAX_PLAYER_TEXTDRAWS} for one player at most.`));
  }

  if (textures > MAX_TEXTURES) {
    issues.push(toIssue(null, EIssueCode.TOO_MANY_TEXTURES, `There are ${textures} sprites and model previews, and the game holds ${MAX_TEXTURES} textures at once, so it cannot draw them all while they are all shown.`));
  }

  return issues;
}

/**
 * @description
 * List what the game or the server would refuse, drop or distort in a document: the issues with each of its
 * TextDraws in turn, then ids and names that come twice, then what there is too much of.
 *
 * @param document - The document to check
 * @returns The issues with the document, none if the game takes it as it is
 */
export function validateDocument(document: IDocument): Array<IIssue> {
  const { textdraws } = document;

  return [
    ...textdraws.flatMap(textdraw => validateTextDraw(textdraw)),
    ...validateDuplicates(textdraws),
    ...validateCounts(textdraws),
  ];
}

/**
 * @description
 * List what keeps a TextDraw of a document from taking a name, without checking anything else of the document:
 * the name is not one a Pawn variable can have, or another TextDraw of the document has it already.
 * Any other TextDraw counts, whether it comes before or after, where validateDocument tells of the later one only.
 * The name is taken as it is given: names differ by their case, and by the spaces around them.
 *
 * @param document - The document the TextDraw is in, or is about to be added to
 * @param textdrawId - The id of the TextDraw to name, which is the one TextDraw that may have the name already
 * @param name - The name it would take
 * @returns The issues with the name, none if the TextDraw can take it
 */
export function validateName(document: IDocument, textdrawId: string, name: string): Array<IIssue> {
  const isTaken = document.textdraws.some(textdraw => textdraw.id !== textdrawId && textdraw.name === name);

  return [
    ...validateVariableName(textdrawId, name),
    ...(isTaken ? [toIssue(textdrawId, EIssueCode.DUPLICATE_NAME, `Another TextDraw is named ${name} too, so the two would be exported as one Pawn variable.`)] : []),
  ];
}
