import type { IIssue } from "../../src/types/issue.type.ts";
import type { ITextDraw, TTextDrawInit } from "../../src/types/textdraw.type.ts";

import { describe, expect, it } from "vitest";

import { EAlignment } from "../../src/enums/alignment.enum.ts";
import { EFont } from "../../src/enums/font.enum.ts";
import { EIssueCode } from "../../src/enums/issue-code.enum.ts";
import { EKeyAction } from "../../src/enums/key-action.enum.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { ESeverity } from "../../src/enums/severity.enum.ts";
import { createDocument } from "../../src/helpers/document.helper.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";
import { validateDocument, validateName, validateTextDraw } from "../../src/helpers/validation.helper.ts";



/**
 * @description
 * The four fonts that draw text
 */
const TEXT_FONTS = [EFont.GOTHIC, EFont.SUBTITLES, EFont.MENU, EFont.PRICEDOWN];

/**
 * @description
 * A key token, which a text can hold only if it is short enough
 */
const KEY_TOKEN = "~k~~PED_SPRINT~";

/**
 * @description
 * The letters and the signs of the 14 tokens that draw a button, as they are written small
 */
const BUTTON_LETTERS = ["u", "d", "<", ">", "x", "o", "q", "t", "k", "m", "a", "j", "v", "c"];

/**
 * @description
 * Create a TextDraw to check, which is the default one but for what it is given
 *
 * @param init - Whatever differs from the defaults
 * @returns The TextDraw
 */
function make(init: Partial<TTextDrawInit> = {}): ITextDraw {
  return createTextDraw({ id: "a", name: "gTest", ...init });
}

/**
 * @description
 * Create as many TextDraws as asked, each with an id and a name of its own
 *
 * @param count - How many TextDraws to create
 * @param prefix - What the ids and names start with, to keep two lists apart
 * @param init - Whatever differs from the defaults, in all of them
 * @returns The TextDraws
 */
function makeMany(count: number, prefix: string, init: Partial<TTextDrawInit> = {}): Array<ITextDraw> {
  return Array.from({ length: count }, (_, index) => make({ ...init, id: `${prefix}${index}`, name: `g${prefix}${index}` }));
}

/**
 * @description
 * Keep the codes of a list of issues, which is what most tests compare
 *
 * @param issues - The issues
 * @returns Their codes, in the same order
 */
function codesOf(issues: Array<IIssue>): Array<string> {
  return issues.map(issue => issue.code);
}

describe("validateTextDraw", () => {
  it("should find nothing wrong with a TextDraw left at its defaults", () => {
    expect(validateTextDraw(make())).toEqual([]);
  });

  it("should find nothing wrong with text that uses tokens the way the game reads them", () => {
    expect(validateTextDraw(make({ text: "~r~Red ~h~lighter~n~~w~white ~k~~PED_SPRINT~ ~~" }))).toEqual([]);
  });

  it("should tell which TextDraw an issue is with, how much it matters and why", () => {
    const [issue] = validateTextDraw(make({ id: "speed", text: "" }));

    expect(issue).toEqual({
      code: EIssueCode.EMPTY_TEXT,
      severity: ESeverity.ERROR,
      textdrawId: "speed",
      message: "The text is empty, or is only spaces, which open.mp strips. The game draws nothing of an empty text, the box included. An underscore draws a blank.",
    });
  });

  describe("a name", () => {
    /**
     * @description
     * What an issue with a name says after the name itself
     */
    const RULE = " is not a name a Pawn variable can have. A name is made of the letters a to z in either case, digits, underscores and at signs. It starts with a letter or an underscore, is 31 characters long at most, and is neither an underscore alone nor a name Pawn has a use for already, such as new or true.";

    it("should be taken when a Pawn variable can have it", () => {
      for (const name of ["gLogo", "TextDraw1", "_hud_2", "td@", "__", "a".repeat(31), "New", "TextDrawCreate"]) {
        expect(validateTextDraw(make({ name }))).toEqual([]);
      }
    });

    it("should be refused when it holds what the compiler reads no name from, and say what a name may be", () => {
      expect(validateTextDraw(make({ id: "hud", name: "my hud 1" }))).toEqual([{
        code: EIssueCode.INVALID_NAME,
        severity: ESeverity.ERROR,
        textdrawId: "hud",
        message: `"my hud 1"${RULE}`,
      }]);
    });

    it("should be refused when it is empty, starts with a digit or an at sign, or is an underscore alone", () => {
      for (const name of ["", "9lives", "@hud", "@", "_", "hud-box", "año", " hud"]) {
        expect(codesOf(validateTextDraw(make({ name })))).toEqual([EIssueCode.INVALID_NAME]);
      }
    });

    it("should be refused when it is longer than the compiler keeps", () => {
      expect(validateTextDraw(make({ name: "a".repeat(31) }))).toEqual([]);
      expect(codesOf(validateTextDraw(make({ name: "a".repeat(32) })))).toEqual([EIssueCode.INVALID_NAME]);
    });

    it("should be refused when Pawn has a use for it already, in the case it is written in", () => {
      for (const name of ["new", "static", "sizeof", "true", "false", "cellmax", "debug", "EOS", "__line"]) {
        expect(codesOf(validateTextDraw(make({ name })))).toEqual([EIssueCode.INVALID_NAME]);
      }

      expect(validateTextDraw(make({ name: "True" }))).toEqual([]);
    });

    it("should be written in the message so that a character that does not show can be told", () => {
      const [issue] = validateTextDraw(make({ name: "hud\n\"box\"" }));

      expect(issue?.message).toBe(`"hud\\n\\"box\\""${RULE}`);
    });

    it("should be told before anything else of the TextDraw, for every font", () => {
      expect(codesOf(validateTextDraw(make({ name: "my hud", text: "" })))).toEqual([EIssueCode.INVALID_NAME, EIssueCode.EMPTY_TEXT]);
      expect(codesOf(validateTextDraw(make({ name: "my hud", font: EFont.SPRITE, text: "hud" })))).toEqual([EIssueCode.INVALID_NAME, EIssueCode.SPRITE_WITHOUT_COLON]);
      expect(codesOf(validateTextDraw(make({ name: "my hud", font: EFont.PREVIEW })))).toEqual([EIssueCode.INVALID_NAME]);
    });
  });

  describe("a text that is too long", () => {
    it("should take 799 bytes", () => {
      expect(validateTextDraw(make({ text: "a".repeat(799) }))).toEqual([]);
    });

    it("should refuse 800 bytes, whatever the font", () => {
      for (const font of Object.values(EFont)) {
        const issues = validateTextDraw(make({ font, text: `hud:${"a".repeat(796)}` }));

        expect(codesOf(issues)).toContain(EIssueCode.TEXT_TOO_LONG);
      }
    });

    it("should be an error that tells how long the text is", () => {
      const [issue] = validateTextDraw(make({ text: "a".repeat(800) }));

      expect(issue?.severity).toBe(ESeverity.ERROR);
      expect(issue?.message).toContain("800 bytes long, and 799 is the most");
    });
  });

  describe("tildes", () => {
    it("should refuse an odd number of them", () => {
      for (const text of ["~", "100~", "~r~Red~", "~rRed", "a~b~c~d"]) {
        expect(codesOf(validateTextDraw(make({ text })))).toEqual([EIssueCode.UNMATCHED_TILDE]);
      }
    });

    it("should take an even number of them", () => {
      for (const text of ["~r~Red", "~~", "~r~~h~~h~Red~n~", "a~b~c"]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should take 23 characters between a pair", () => {
      expect(validateTextDraw(make({ text: `~${"z".repeat(23)}~` }))).toEqual([]);
    });

    it("should refuse 24 characters between a pair", () => {
      const issues = validateTextDraw(make({ text: `Speed ~${"a".repeat(24)}~` }));

      expect(codesOf(issues)).toEqual([EIssueCode.TILDE_CODE_TOO_LONG]);
      expect(issues[0]?.severity).toBe(ESeverity.ERROR);
    });

    it("should count only what is between a pair, not what is between two pairs", () => {
      expect(validateTextDraw(make({ text: `~r~${"a".repeat(100)}~w~` }))).toEqual([]);
    });

    it("should call a pair that nothing closes unmatched, however long it runs", () => {
      expect(codesOf(validateTextDraw(make({ text: `~${"a".repeat(100)}` })))).toEqual([EIssueCode.UNMATCHED_TILDE]);
    });

    it("should tell both when a pair is too long and a tilde is left over", () => {
      const issues = validateTextDraw(make({ text: `~${"a".repeat(24)}~ 100~` }));

      expect(codesOf(issues)).toEqual([EIssueCode.UNMATCHED_TILDE, EIssueCode.TILDE_CODE_TOO_LONG]);
    });

    it("should check a sprite's text too, which the game reads the same way", () => {
      expect(codesOf(validateTextDraw(make({ font: EFont.SPRITE, text: "hud:radar~" })))).toContain(EIssueCode.UNMATCHED_TILDE);
    });

    it("should leave a model preview's text alone, which the game does not draw", () => {
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: `~${"a".repeat(24)}~ 100~` }))).toEqual([]);
    });
  });

  describe("a key token", () => {
    it("should fit in a text of 255 bytes", () => {
      expect(validateTextDraw(make({ text: KEY_TOKEN.padEnd(255, "a") }))).toEqual([]);
    });

    it("should not fit in a text of 256 bytes", () => {
      const issues = validateTextDraw(make({ text: KEY_TOKEN.padEnd(256, "a") }));

      expect(codesOf(issues)).toEqual([EIssueCode.KEY_TOKEN_IN_LONG_TEXT]);
      expect(issues[0]?.severity).toBe(ESeverity.ERROR);
    });

    it("should be told by a k in either case after the tilde that opens a pair", () => {
      for (const token of ["~K~~PED_SPRINT~", "~r~~k~~PED_SPRINT~", "~kite~"]) {
        expect(codesOf(validateTextDraw(make({ text: token.padEnd(256, "a") })))).toEqual([EIssueCode.KEY_TOKEN_IN_LONG_TEXT]);
      }
    });

    it("should not be seen in a k anywhere but right after the tilde that opens a pair", () => {
      for (const text of ["~r~kite", "k~r~", "kkk", "~wk~"]) {
        expect(validateTextDraw(make({ text: text.padEnd(256, "a") }))).toEqual([]);
      }
    });

    it("should not be told of in a text with a tilde left over, which the game replaces first", () => {
      const issues = validateTextDraw(make({ text: `${KEY_TOKEN.padEnd(256, "a")}~` }));

      expect(codesOf(issues)).toEqual([EIssueCode.UNMATCHED_TILDE]);
    });

    it("should not be told of in a text with a pair that is too long, which the game replaces first", () => {
      const issues = validateTextDraw(make({ text: `${KEY_TOKEN}~${"a".repeat(24)}~`.padEnd(256, "a") }));

      expect(codesOf(issues)).toEqual([EIssueCode.TILDE_CODE_TOO_LONG]);
    });
  });

  describe("the action a key token names", () => {
    it("should be any of the 48 the game knows by a name of 23 characters or fewer", () => {
      const actions = Object.values(EKeyAction).filter(action => action.length <= 23);

      expect(actions).toHaveLength(48);

      for (const action of actions) {
        expect(validateTextDraw(make({ text: `Press ~k~~${action}~ now` }))).toEqual([]);
      }
    });

    it("should be refused as a pair that is too long when its name is longer, which the game replaces the text for", () => {
      const actions = Object.values(EKeyAction).filter(action => action.length > 23);

      expect(actions).toEqual([
        EKeyAction.PED_CENTER_CAMERA_BEHIND_PLAYER,
        EKeyAction.PED_1RST_PERSON_LOOK_LEFT,
        EKeyAction.PED_1RST_PERSON_LOOK_RIGHT,
        EKeyAction.PED_1RST_PERSON_LOOK_DOWN,
        EKeyAction.VEHICLE_RADIO_STATION_UP,
        EKeyAction.VEHICLE_RADIO_STATION_DOWN,
        EKeyAction.SHOW_MOUSE_POINTER_TOGGLE,
        EKeyAction.CAMERA_CHANGE_VIEW_ALL_SITUATIONS,
      ]);

      for (const action of actions) {
        expect(codesOf(validateTextDraw(make({ text: `Press ~k~~${action}~ now` })))).toEqual([EIssueCode.TILDE_CODE_TOO_LONG]);
      }
    });

    it("should be refused when the game does not know it", () => {
      for (const text of ["~k~~JUMP~", "Press ~k~~PED_WALK~ to walk", "~k~~~", "~k~~ ~"]) {
        expect(codesOf(validateTextDraw(make({ text })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
      }
    });

    it("should be an error that tells what the game does with the token", () => {
      const [issue] = validateTextDraw(make({ id: "hint", text: "~k~~JUMP~" }));

      expect(issue).toEqual({
        code: EIssueCode.UNKNOWN_KEY_ACTION,
        severity: ESeverity.ERROR,
        textdrawId: "hint",
        message: "A key token is not followed by the name of an action the game knows, between tildes. The game takes the token and the byte after it out of the text, and a tilde left without its partner makes it read past the end of the text.",
      });
    });

    it("should be read in capitals only", () => {
      for (const text of ["~k~~ped_sprint~", "~k~~Ped_Sprint~", "~k~~PED_SPRINt~"]) {
        expect(codesOf(validateTextDraw(make({ text })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
      }
    });

    it("should be closed by a tilde right after its last letter", () => {
      expect(validateTextDraw(make({ text: "~k~~PED_FIREWEAPON~" }))).toEqual([]);
      expect(validateTextDraw(make({ text: "~k~~PED_FIREWEAPON_ALT~" }))).toEqual([]);

      for (const text of ["~k~~PED_FIREWEAPON_AL~", "~k~~PED_FIREWEAPON_ALTS~", "~k~~PED_FIREWEAPON ~", "~k~~ PED_FIREWEAPON~", "~k~~PED_~"]) {
        expect(codesOf(validateTextDraw(make({ text })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
      }
    });

    it("should be missed by a key token that nothing follows, or that no tilde follows", () => {
      for (const text of ["Press ~k~", "~k~ to jump", "~k~PED_SPRINT"]) {
        expect(codesOf(validateTextDraw(make({ text })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
      }
    });

    it("should be told once, however many key tokens name none", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~JUMP~ ~k~~PED_SPRINT~ ~k~~RUN~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should be looked for after every key token of a text", () => {
      expect(validateTextDraw(make({ text: "~k~~GO_LEFT~~k~~GO_RIGHT~ ~k~~GO_FORWARD~" }))).toEqual([]);
      expect(codesOf(validateTextDraw(make({ text: "~k~~GO_LEFT~~k~~GO_RIGHT~ ~k~~GO_UP~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should not be looked for after a key token written with a capital, which the game does not replace", () => {
      expect(validateTextDraw(make({ text: "~K~~RUN~" }))).toEqual([]);
    });

    it("should not be looked for after a k that stands between two tokens, when the client finds no key token", () => {
      expect(validateTextDraw(make({ text: "~r~k~w~ite" }))).toEqual([]);
    });

    it("should be looked for after a k that stands between two tokens, once the client finds a key token", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~PED_SPRINT~ ~r~k~w~ite" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
      expect(codesOf(validateTextDraw(make({ text: "~K~ ~r~k~w~ite" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should not be told of in a text the game replaces first", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~JUMP~~" })))).toEqual([EIssueCode.UNMATCHED_TILDE]);
      expect(codesOf(validateTextDraw(make({ text: `~k~~JUMP~~${"a".repeat(24)}~` })))).toEqual([EIssueCode.TILDE_CODE_TOO_LONG]);
      expect(codesOf(validateTextDraw(make({ text: "~k~~JUMP~".padEnd(256, "a") })))).toEqual([EIssueCode.KEY_TOKEN_IN_LONG_TEXT]);
    });

    it("should be told of in a text of 255 bytes, which the game keeps", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~JUMP~".padEnd(255, "a") })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should not be looked for in a sprite or a model preview, whose text the game does not print", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "hud:~k~~JUMP~" }))).toEqual([]);
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "~k~~JUMP~" }))).toEqual([]);
    });
  });

  describe("a new line token", () => {
    it("should be taken when it is written as three bytes, in either case", () => {
      for (const text of ["A~n~B", "A~N~B", "~n~A", "A~n~", "A~n~~n~B", "~r~A~n~~h~B"]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should be warned about when it is written longer", () => {
      for (const text of ["A~nn~B", "A~new~B", "A~N1~B", "A~n ~B", "A~nl~B~n~C", "A~n\n~B"]) {
        const issues = validateTextDraw(make({ text }));

        expect(codesOf(issues)).toEqual([EIssueCode.NEW_LINE_TOKEN_TOO_LONG]);
        expect(issues[0]?.severity).toBe(ESeverity.WARNING);
      }
    });

    it("should tell what the game does with it", () => {
      const [issue] = validateTextDraw(make({ id: "rules", text: "Rules~new~Be kind" }));

      expect(issue).toEqual({
        code: EIssueCode.NEW_LINE_TOKEN_TOO_LONG,
        severity: ESeverity.WARNING,
        textdrawId: "rules",
        message: "A new line token is written longer than ~n~. The game takes it to be three bytes long where it ends the line, and cuts the line in the wrong place.",
      });
    });

    it("should be told by the character after the tilde that opens it, and by no other", () => {
      for (const text of ["A~en~B", "A~rn~B", "A~ n~B", "A~~n~~B", "An~r~nB", "A~hnn~B"]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should be warned about at the 23 characters a pair can hold, and left to the pair's own rule beyond", () => {
      expect(codesOf(validateTextDraw(make({ text: `A~n${"x".repeat(22)}~B` })))).toEqual([EIssueCode.NEW_LINE_TOKEN_TOO_LONG]);
      expect(codesOf(validateTextDraw(make({ text: `A~n${"x".repeat(23)}~B` })))).toEqual([EIssueCode.TILDE_CODE_TOO_LONG]);
    });

    it("should be told once, however many are written longer", () => {
      expect(codesOf(validateTextDraw(make({ text: "A~new~B~nl~C" })))).toEqual([EIssueCode.NEW_LINE_TOKEN_TOO_LONG]);
    });

    it("should not be told of in a text with a tilde left over, which the game replaces first", () => {
      expect(codesOf(validateTextDraw(make({ text: "A~new~B~" })))).toEqual([EIssueCode.UNMATCHED_TILDE]);
    });

    it("should not be seen in the name of an action, which the game puts the name of a key in place of", () => {
      expect(validateTextDraw(make({ text: "~k~~NETWORK_TALK~" }))).toEqual([]);
      expect(validateTextDraw(make({ text: "Talk: ~k~~NETWORK_TALK~~n~Walk: ~k~~SNEAK_ABOUT~" }))).toEqual([]);
    });

    it("should be looked for in what the key tokens leave of a text", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~PED_SPRINT~~new~Run" })))).toEqual([EIssueCode.NEW_LINE_TOKEN_TOO_LONG]);
      expect(codesOf(validateTextDraw(make({ text: "~k~ab~new~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION, EIssueCode.NEW_LINE_TOKEN_TOO_LONG]);
    });

    it("should not be looked for in a text a key token leaves a tilde without its partner in", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~NOPE~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
      expect(codesOf(validateTextDraw(make({ text: "~k~~NOPE~~new~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
      expect(codesOf(validateTextDraw(make({ text: "~k~~JUMP~new~r~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should be warned about when the name of a key lands in it, in a text the client finds a key token in", () => {
      for (const text of ["~K~ Go~n~k~~GO_LEFT~~on", "~k~~PED_SPRINT~ Go~n~k~~GO_LEFT~~on", "Go~N~k~~GO_LEFT~~on ~k~~PED_SPRINT~"]) {
        const issues = validateTextDraw(make({ text }));

        expect(codesOf(issues)).toEqual([EIssueCode.NEW_LINE_TOKEN_TOO_LONG]);
        expect(issues[0]?.severity).toBe(ESeverity.WARNING);
      }
    });

    it("should tell that it is the name of a key that makes it longer", () => {
      const [issue] = validateTextDraw(make({ id: "hint", text: "~K~ Go~n~k~~GO_LEFT~~on" }));

      expect(issue).toEqual({
        code: EIssueCode.NEW_LINE_TOKEN_TOO_LONG,
        severity: ESeverity.WARNING,
        textdrawId: "hint",
        message: "The game puts the name of a key in a new line token, which is longer than ~n~ for it. The game takes it to be three bytes long where it ends the line, and cuts the line in the wrong place.",
      });
    });

    it("should tell that it is written longer when it is so without the name of a key too", () => {
      const [issue] = validateTextDraw(make({ text: "~K~ Go~nn~k~~GO_LEFT~~on" }));

      expect(issue?.message).toBe("A new line token is written longer than ~n~. The game takes it to be three bytes long where it ends the line, and cuts the line in the wrong place.");
    });

    it("should be taken where the client finds no key token, so that the game puts no name in the text", () => {
      expect(validateTextDraw(make({ text: "Go~n~k~~GO_LEFT~~on" }))).toEqual([]);
    });

    it("should not be judged when the name of a key comes first in the token, whatever is written after that name", () => {
      expect(validateTextDraw(make({ text: "~K~Go~~k~~GO_LEFT~n~on" }))).toEqual([]);
      expect(validateTextDraw(make({ text: "~K~Go~~k~~GO_LEFT~new~on" }))).toEqual([]);
    });

    it("should not be told as written longer where a key token that names no action moved the pairs and the name of a key comes first in it", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~JUMP~~<~~r~~r~~k~~GO_LEFT~~k~~new~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should be taken when the name of a key comes right before it or right after it", () => {
      expect(validateTextDraw(make({ text: "~k~~GO_LEFT~~n~~k~~GO_RIGHT~" }))).toEqual([]);
    });

    it("should not be judged when the name of a key comes first in the token, which that name then decides", () => {
      expect(validateTextDraw(make({ text: "~K~Go~~k~~GO_LEFT~n~on" }))).toEqual([]);
    });

    it("should not be looked for where a key token that names no action leaves a tilde without its partner", () => {
      expect(codesOf(validateTextDraw(make({ text: "~K~ Go~n~k~~NOPE~~on" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should not be looked for in a sprite or a model preview, whose text the game does not print", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "hud:~new~" }))).toEqual([]);
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "A~new~B" }))).toEqual([]);
    });
  });

  describe("a button token", () => {
    it("should be taken when it is written as three bytes, for every button and in either case", () => {
      for (const letter of BUTTON_LETTERS.filter(letter => letter !== "k")) {
        expect(validateTextDraw(make({ text: `A~${letter}~B` }))).toEqual([]);
        expect(validateTextDraw(make({ text: `A~${letter.toUpperCase()}~B` }))).toEqual([]);
      }
    });

    it("should be taken as the three bytes of a capital K, where those of a small k are a key token", () => {
      expect(validateTextDraw(make({ text: "A~K~B" }))).toEqual([]);
      expect(codesOf(validateTextDraw(make({ text: "A~k~B" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should be warned about when it is written one byte longer, for every button and in either case", () => {
      for (const letter of BUTTON_LETTERS) {
        for (const text of [`A~${letter}p~B`, `A~${letter.toUpperCase()}P~B`]) {
          const issues = validateTextDraw(make({ text }));

          expect(codesOf(issues)).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
          expect(issues[0]?.severity).toBe(ESeverity.WARNING);
        }
      }
    });

    it("should be warned about whatever follows its first character", () => {
      for (const text of ["A~up~B", "A~uu~B", "A~u ~B", "A~<<~B", "A~>1~B", "A~x\n~B", "A~down~B~u~C"]) {
        expect(codesOf(validateTextDraw(make({ text })))).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
      }
    });

    it("should tell what the game does with it", () => {
      const [issue] = validateTextDraw(make({ id: "keys", text: "Press ~up~ to go on" }));

      expect(issue).toEqual({
        code: EIssueCode.BUTTON_TOKEN_TOO_LONG,
        severity: ESeverity.WARNING,
        textdrawId: "keys",
        message: "A button token is written longer than three bytes. Where a line wraps at it, the game steps back three bytes to take the button to the next line and lands inside the token: the tilde that closed it is left without its partner, which makes the game read past the end of the text.",
      });
    });

    it("should be told by the character after the tilde that opens it, and by no other", () => {
      for (const text of ["A~ru~B", "A~zu~B", "A~ u~B", "A~~u~~B", "Au~r~uB", "A~hup~B", "A~Lx~B", "A~1u~B"]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should be warned about at the 23 characters a pair can hold, and left to the pair's own rule beyond", () => {
      expect(codesOf(validateTextDraw(make({ text: `A~u${"x".repeat(22)}~B` })))).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
      expect(codesOf(validateTextDraw(make({ text: `A~u${"x".repeat(23)}~B` })))).toEqual([EIssueCode.TILDE_CODE_TOO_LONG]);
    });

    it("should be told once, however many are written longer", () => {
      expect(codesOf(validateTextDraw(make({ text: "A~up~B~down~C" })))).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
    });

    it("should be told after a new line token that is written longer too", () => {
      expect(codesOf(validateTextDraw(make({ text: "A~up~B~new~C" })))).toEqual([EIssueCode.NEW_LINE_TOKEN_TOO_LONG, EIssueCode.BUTTON_TOKEN_TOO_LONG]);
    });

    it("should not be told of in a text with a tilde left over, which the game replaces first", () => {
      expect(codesOf(validateTextDraw(make({ text: "A~up~B~" })))).toEqual([EIssueCode.UNMATCHED_TILDE]);
    });

    it("should be seen in a token that starts with a k and is not the three bytes of a key token", () => {
      expect(codesOf(validateTextDraw(make({ text: "Fly a ~kite~" })))).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
      expect(codesOf(validateTextDraw(make({ text: "Fly a ~Kite~" })))).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
    });

    it("should not be seen in the name of an action, which the game puts the name of a key in place of", () => {
      for (const action of [EKeyAction.VEHICLE_HORN, EKeyAction.CONVERSATION_YES, EKeyAction.TOGGLE_DPAD, EKeyAction.TAKE_SCREEN_SHOT]) {
        expect(validateTextDraw(make({ text: `Press ~k~~${action}~ now` }))).toEqual([]);
      }
    });

    it("should be seen in the name of an action after a key token written with a capital, which the game does not replace", () => {
      expect(codesOf(validateTextDraw(make({ text: "~K~~VEHICLE_HORN~" })))).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
    });

    it("should be looked for in what the key tokens leave of a text", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~PED_SPRINT~~up~Run" })))).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
      expect(codesOf(validateTextDraw(make({ text: "~k~ab~up~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION, EIssueCode.BUTTON_TOKEN_TOO_LONG]);
    });

    it("should not be looked for in a text a key token leaves a tilde without its partner in", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~NOPE~~up~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should be warned about when the name of a key lands in it, in a text the client finds a key token in", () => {
      for (const text of ["~K~ Go~u~k~~GO_LEFT~~on", "~k~~PED_SPRINT~ Go~<~k~~GO_LEFT~~on", "Go~X~k~~GO_LEFT~~on ~k~~PED_SPRINT~"]) {
        const issues = validateTextDraw(make({ text }));

        expect(codesOf(issues)).toEqual([EIssueCode.BUTTON_TOKEN_TOO_LONG]);
        expect(issues[0]?.severity).toBe(ESeverity.WARNING);
      }
    });

    it("should tell that it is the name of a key that makes it longer", () => {
      const [issue] = validateTextDraw(make({ id: "hint", text: "~K~ Go~u~k~~GO_LEFT~~on" }));

      expect(issue).toEqual({
        code: EIssueCode.BUTTON_TOKEN_TOO_LONG,
        severity: ESeverity.WARNING,
        textdrawId: "hint",
        message: "The game puts the name of a key in a button token, which is longer than three bytes for it. Where a line wraps at it, the game steps back three bytes to take the button to the next line and lands inside the token: the tilde that closed it is left without its partner, which makes the game read past the end of the text.",
      });
    });

    it("should tell that it is written longer when it is so without the name of a key too", () => {
      const [issue] = validateTextDraw(make({ text: "~K~ Go~up~k~~GO_LEFT~~on" }));

      expect(issue?.message).toMatch(/^A button token is written longer than three bytes\. /);
    });

    it("should be taken where the client finds no key token, so that the game puts no name in the text", () => {
      expect(validateTextDraw(make({ text: "Go~u~k~~GO_LEFT~~on" }))).toEqual([]);
    });

    it("should be taken when the name of a key comes right before it or right after it", () => {
      expect(validateTextDraw(make({ text: "~k~~GO_LEFT~~u~~k~~GO_RIGHT~" }))).toEqual([]);
    });

    it("should not be judged when the name of a key comes first in the token, which that name then decides", () => {
      expect(validateTextDraw(make({ text: "~K~Go~~k~~GO_LEFT~u~on" }))).toEqual([]);
    });

    it("should not be judged either when what is written after that name is longer than a button token", () => {
      expect(validateTextDraw(make({ text: "~K~Go~~k~~GO_LEFT~up~on" }))).toEqual([]);
      expect(validateTextDraw(make({ text: "~K~Go~~k~~GO_LEFT~u~k~~GO_RIGHT~p~on" }))).toEqual([]);
    });

    it("should not be told as written longer where a key token that names no action moved the pairs and the name of a key comes first in it", () => {
      expect(codesOf(validateTextDraw(make({ text: "~k~~JUMP~~<~~r~~r~~k~~GO_LEFT~~k~~up~" })))).toEqual([EIssueCode.UNKNOWN_KEY_ACTION]);
    });

    it("should be told as written longer when another token of the text is, whatever the name of a key comes first in", () => {
      const [issue, ...others] = validateTextDraw(make({ text: "~K~Go~~k~~GO_LEFT~up~on~down~" }));

      expect(others).toEqual([]);
      expect(issue?.message).toMatch(/^A button token is written longer than three bytes\. /);
    });

    it("should be told once as made longer by the name of a key when two names land in it", () => {
      const [issue, ...others] = validateTextDraw(make({ text: "~K~~u~k~~GO_LEFT~~k~~GO_RIGHT~~" }));

      expect(others).toEqual([]);
      expect(issue?.message).toMatch(/^The game puts the name of a key in a button token, which is longer than three bytes for it\. /);
    });

    it("should be told as written longer when it is so on both sides of the name of a key", () => {
      const [issue, ...others] = validateTextDraw(make({ text: "~K~ Go~u~k~~GO_LEFT~x~on" }));

      expect(others).toEqual([]);
      expect(issue?.message).toMatch(/^A button token is written longer than three bytes\. /);
    });

    it("should be told with a new line token the name of a key lands in too", () => {
      expect(codesOf(validateTextDraw(make({ text: "~K~~n~k~~GO_LEFT~~~u~k~~GO_RIGHT~~" })))).toEqual([EIssueCode.NEW_LINE_TOKEN_TOO_LONG, EIssueCode.BUTTON_TOKEN_TOO_LONG]);
    });

    it("should not be looked for in a sprite or a model preview, whose text the game does not print", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "hud:~up~" }))).toEqual([]);
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "A~up~B" }))).toEqual([]);
    });
  });

  describe("a text that draws nothing", () => {
    it("should refuse an empty text and one of only spaces, for every font that draws text", () => {
      for (const font of TEXT_FONTS) {
        for (const text of ["", " ", "     "]) {
          expect(codesOf(validateTextDraw(make({ font, text })))).toEqual([EIssueCode.EMPTY_TEXT]);
        }
      }
    });

    it("should take an underscore, and text with spaces around it", () => {
      for (const text of ["_", " a", "a ", "_ "]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should take a text of blanks that are not spaces, which open.mp does not strip", () => {
      for (const text of ["\t", "\n"]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should refuse a text that starts with an asterisk", () => {
      const issues = validateTextDraw(make({ text: "*New*" }));

      expect(codesOf(issues)).toEqual([EIssueCode.LEADING_ASTERISK]);
      expect(issues[0]?.severity).toBe(ESeverity.ERROR);
    });

    it("should take an asterisk anywhere but at the start", () => {
      expect(validateTextDraw(make({ text: "New*" }))).toEqual([]);
    });

    it("should leave the empty text of a model preview alone", () => {
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "" }))).toEqual([]);
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "*" }))).toEqual([]);
    });
  });

  describe("a color written as {RRGGBB}", () => {
    it("should be warned about, in either case", () => {
      for (const text of ["{FF0000}Red", "Now {00ff7f}green", "{A1b2C3}"]) {
        const issues = validateTextDraw(make({ text }));

        expect(codesOf(issues)).toEqual([EIssueCode.EMBEDDED_COLOR]);
        expect(issues[0]?.severity).toBe(ESeverity.WARNING);
      }
    });

    it("should not be seen in braces that hold anything else", () => {
      for (const text of ["{FF00}", "{GGGGGG}", "{FF0000FF}", "FF0000", "{ FF0000 }", "{}"]) {
        expect(validateTextDraw(make({ text }))).toEqual([]);
      }
    });

    it("should be left alone in a model preview, which draws no text", () => {
      expect(validateTextDraw(make({ font: EFont.PREVIEW, text: "{FF0000}" }))).toEqual([]);
    });
  });

  describe("a sprite", () => {
    it("should take a library and a texture with a colon between them", () => {
      for (const text of ["hud:radar_impound", "LD_SPAC:white", "samaps:map", "mdl-2000:texture", "a:b:c"]) {
        expect(validateTextDraw(make({ font: EFont.SPRITE, text }))).toEqual([]);
      }
    });

    it("should refuse a text with no colon", () => {
      for (const text of ["", "_", "hud", "hud radar_impound"]) {
        const issues = validateTextDraw(make({ font: EFont.SPRITE, text }));

        expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_WITHOUT_COLON]);
        expect(issues[0]?.severity).toBe(ESeverity.ERROR);
      }
    });

    it("should take a text of 63 characters", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: `hud:${"a".repeat(59)}` }))).toEqual([]);
    });

    it("should refuse a text of 64 characters", () => {
      const issues = validateTextDraw(make({ font: EFont.SPRITE, text: `hud:${"a".repeat(60)}` }));

      expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_TEXT_TOO_LONG]);
      expect(issues[0]?.severity).toBe(ESeverity.ERROR);
      expect(issues[0]?.message).toContain("63 characters long at most, and this one is 64");
    });

    it("should refuse a slash or a backslash", () => {
      for (const text of ["hud/extra:radar", "hud:radar\\impound", "../hud:radar", "hud:/"]) {
        const issues = validateTextDraw(make({ font: EFont.SPRITE, text }));

        expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_WITH_SLASH]);
        expect(issues[0]?.severity).toBe(ESeverity.ERROR);
      }
    });

    it("should take a library whose name is 10 characters long", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "abcdefghij:texture" }))).toEqual([]);
    });

    it("should warn about a library whose name is 11 characters long", () => {
      const issues = validateTextDraw(make({ font: EFont.SPRITE, text: "abcdefghijk:texture" }));

      expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_LIBRARY_TOO_LONG]);
      expect(issues[0]?.severity).toBe(ESeverity.WARNING);
    });

    it("should take the vehicle previews, the one long library the game knows by its whole name", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "vehicleprev:400" }))).toEqual([]);
      expect(codesOf(validateTextDraw(make({ font: EFont.SPRITE, text: "VehiclePrev:400" })))).toEqual([EIssueCode.SPRITE_LIBRARY_TOO_LONG]);
    });

    it("should measure the library up to the first colon", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "hud:a_long_texture_name:x" }))).toEqual([]);
    });

    it("should tell everything wrong with a text at once", () => {
      const issues = validateTextDraw(make({ font: EFont.SPRITE, text: `models/txd/${"a".repeat(60)}` }));

      expect(codesOf(issues)).toEqual([EIssueCode.SPRITE_WITHOUT_COLON, EIssueCode.SPRITE_TEXT_TOO_LONG, EIssueCode.SPRITE_WITH_SLASH]);
    });

    it("should not hold a sprite to what only matters for text", () => {
      expect(validateTextDraw(make({ font: EFont.SPRITE, text: "*:{FF0000}" }))).toEqual([]);
    });

    it("should not hold text or a model preview to what only matters for a sprite", () => {
      const text = `a/b\\c ${"a".repeat(70)}`;

      for (const font of [...TEXT_FONTS, EFont.PREVIEW]) {
        expect(validateTextDraw(make({ font, text }))).toEqual([]);
      }
    });
  });

  describe("a selectable TextDraw", () => {
    it("should be clickable at its defaults, where the text size covers the canvas", () => {
      expect(validateTextDraw(make({ selectable: true }))).toEqual([]);
    });

    it("should warn when a sprite or a model preview has no width or no height", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW]) {
        for (const textSize of [{ x: 0, y: 16 }, { x: 16, y: 0 }, { x: -16, y: 16 }, { x: 16, y: -16 }]) {
          const issues = validateTextDraw(make({ font, text: "hud:radar_impound", selectable: true, textSize }));

          expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
          expect(issues[0]?.severity).toBe(ESeverity.WARNING);
        }
      }
    });

    it("should take a sprite or a model preview with a size, wherever it is", () => {
      for (const font of [EFont.SPRITE, EFont.PREVIEW]) {
        const textdraw = make({ font, text: "hud:radar_impound", selectable: true, position: { x: 600, y: 400 }, textSize: { x: 16, y: 16 } });

        expect(validateTextDraw(textdraw)).toEqual([]);
      }
    });

    it("should warn when centered text has a text size of zero or less", () => {
      for (const textSize of [{ x: 0, y: 100 }, { x: 10, y: 0 }, { x: -10, y: 100 }, { x: 10, y: -100 }]) {
        const issues = validateTextDraw(make({ alignment: EAlignment.CENTER, selectable: true, textSize }));

        expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
      }
    });

    it("should take centered text with a text size, wherever it is", () => {
      const textdraw = make({ alignment: EAlignment.CENTER, selectable: true, position: { x: 320, y: 200 }, textSize: { x: 10, y: 100 } });

      expect(validateTextDraw(textdraw)).toEqual([]);
    });

    it("should warn when the text size of text aligned to a side ends at its x or before it", () => {
      for (const alignment of [EAlignment.LEFT, EAlignment.RIGHT]) {
        for (const x of [300, 299.5, 10]) {
          const issues = validateTextDraw(make({ alignment, selectable: true, position: { x: 300, y: 200 }, textSize: { x, y: 10 } }));

          expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
        }
      }
    });

    it("should take text aligned to a side whose text size ends past its x", () => {
      for (const alignment of [EAlignment.LEFT, EAlignment.RIGHT]) {
        const textdraw = make({ alignment, selectable: true, position: { x: 300, y: 200 }, textSize: { x: 300.5, y: 10 } });

        expect(validateTextDraw(textdraw)).toEqual([]);
      }
    });

    it("should warn when text aligned to a side has no height to click", () => {
      for (const y of [0, -10]) {
        const issues = validateTextDraw(make({ selectable: true, position: { x: 300, y: 200 }, textSize: { x: 400, y } }));

        expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
      }
    });

    it("should warn when a text size of zero or less ends before the screen starts", () => {
      for (const x of [0, -10]) {
        const issues = validateTextDraw(make({ selectable: true, position: { x: -50, y: 200 }, textSize: { x, y: 10 } }));

        expect(codesOf(issues)).toEqual([EIssueCode.NOT_CLICKABLE]);
      }
    });

    it("should take text that starts before the screen and ends on it", () => {
      expect(validateTextDraw(make({ selectable: true, position: { x: -50, y: 200 }, textSize: { x: 10, y: 10 } }))).toEqual([]);
    });

    it("should not mind the text size of a TextDraw that is not selectable", () => {
      expect(validateTextDraw(make({ textSize: { x: 0, y: 0 } }))).toEqual([]);
    });
  });

  describe("a number that is not finite", () => {
    it.each([
      ["position", { position: { x: Number.NaN, y: 0 } }, "The x of the position is not a finite number."],
      ["position", { position: { x: 0, y: Number.POSITIVE_INFINITY } }, "The y of the position is not a finite number."],
      ["letter size", { letterSize: { x: Number.NEGATIVE_INFINITY, y: 1 } }, "The x of the letter size is not a finite number."],
      ["letter size", { letterSize: { x: 1, y: Number.NaN } }, "The y of the letter size is not a finite number."],
      ["text size", { textSize: { x: Number.NaN, y: 1 } }, "The x of the text size is not a finite number."],
      ["text size", { textSize: { x: 1, y: Number.NaN } }, "The y of the text size is not a finite number."],
      ["color", { color: Number.NaN }, "The color is not a finite number."],
      ["box color", { boxColor: Number.POSITIVE_INFINITY }, "The box color is not a finite number."],
      ["background color", { backgroundColor: Number.NaN }, "The background color is not a finite number."],
      ["shadow", { shadow: Number.NaN }, "The shadow is not a finite number."],
      ["outline", { outline: Number.NEGATIVE_INFINITY }, "The outline is not a finite number."],
      ["preview", { preview: { rotation: { x: Number.NaN, y: 0, z: 0 } } }, "The x of the preview's rotation is not a finite number."],
      ["preview", { preview: { rotation: { x: 0, y: Number.NaN, z: 0 } } }, "The y of the preview's rotation is not a finite number."],
      ["preview", { preview: { rotation: { x: 0, y: 0, z: Number.NaN } } }, "The z of the preview's rotation is not a finite number."],
      ["preview", { preview: { zoom: Number.POSITIVE_INFINITY } }, "The zoom of the preview is not a finite number."],
      ["preview", { preview: { model: Number.NaN } }, "The model of the preview is not a finite number."],
      ["preview", { preview: { vehicleColors: [Number.NaN, 1] } }, "The first vehicle color is not a finite number."],
      ["preview", { preview: { vehicleColors: [1, Number.NaN] } }, "The second vehicle color is not a finite number."],
    ] satisfies Array<[string, Partial<TTextDrawInit>, string]>)("should be refused in the %s: %j", (_, init, message) => {
      expect(validateTextDraw(make(init))).toEqual([{
        code: EIssueCode.NON_FINITE_NUMBER,
        severity: ESeverity.ERROR,
        textdrawId: "a",
        message,
      }]);
    });

    it("should be told for every number that is not finite", () => {
      const issues = validateTextDraw(make({ position: { x: Number.NaN, y: Number.NaN }, shadow: Number.NaN }));

      expect(codesOf(issues)).toEqual([EIssueCode.NON_FINITE_NUMBER, EIssueCode.NON_FINITE_NUMBER, EIssueCode.NON_FINITE_NUMBER]);
    });

    it("should not stand in the way of numbers the game allows, however odd", () => {
      const textdraw = make({
        position: { x: -5000.5, y: 99999 },
        letterSize: { x: -1, y: 0 },
        textSize: { x: -640, y: 0.001 },
        preview: { model: -1000, rotation: { x: 720, y: -0.5, z: 1e6 }, zoom: -2, vehicleColors: [255, 0] },
      });

      expect(validateTextDraw(textdraw)).toEqual([]);
    });
  });

  describe("a color", () => {
    it("should be any whole number from 0 to 0xFFFFFFFF", () => {
      for (const color of [0, 1, 0x80000000, 0xFFFFFFFF]) {
        expect(validateTextDraw(make({ color, boxColor: color, backgroundColor: color }))).toEqual([]);
      }
    });

    it("should be refused when it is negative, too large or a fraction", () => {
      for (const color of [-1, 0x100000000, 1.5]) {
        const issues = validateTextDraw(make({ color, boxColor: color, backgroundColor: color }));

        expect(codesOf(issues)).toEqual([EIssueCode.INVALID_COLOR, EIssueCode.INVALID_COLOR, EIssueCode.INVALID_COLOR]);
        expect(issues[0]?.severity).toBe(ESeverity.ERROR);
      }
    });

    it("should be told by what it colors", () => {
      const issues = validateTextDraw(make({ color: -1, boxColor: -2, backgroundColor: -3 }));

      expect(issues.map(issue => issue.message)).toEqual([
        "The color is -1, which is not a whole number from 0 to 0xFFFFFFFF.",
        "The box color is -2, which is not a whole number from 0 to 0xFFFFFFFF.",
        "The background color is -3, which is not a whole number from 0 to 0xFFFFFFFF.",
      ]);
    });
  });

  describe("a shadow or an outline", () => {
    it("should be any whole number from -128 to 127", () => {
      for (const size of [-128, -1, 0, 127]) {
        expect(validateTextDraw(make({ shadow: size, outline: size }))).toEqual([]);
      }
    });

    it("should be warned about beyond -128 or 127, or as a fraction", () => {
      for (const size of [-129, 128, 255, 1.5]) {
        const issues = validateTextDraw(make({ shadow: size, outline: size }));

        expect(codesOf(issues)).toEqual([EIssueCode.NUMBER_OUT_OF_RANGE, EIssueCode.NUMBER_OUT_OF_RANGE]);
        expect(issues[0]?.severity).toBe(ESeverity.WARNING);
      }
    });

    it("should be told with what it is and what the game keeps", () => {
      const issues = validateTextDraw(make({ shadow: 128, outline: -129 }));

      expect(issues.map(issue => issue.message)).toEqual([
        "The shadow is 128, and the game keeps a whole number from -128 to 127.",
        "The outline is -129, and the game keeps a whole number from -128 to 127.",
      ]);
    });
  });

  describe("a model preview's model and vehicle colors", () => {
    it("should be any whole numbers from -32768 to 32767", () => {
      for (const value of [-32768, -1, 0, 32767]) {
        expect(validateTextDraw(make({ preview: { model: value, vehicleColors: [value, value] } }))).toEqual([]);
      }
    });

    it("should be warned about beyond -32768 or 32767, or as fractions", () => {
      for (const value of [-32769, 32768, 65535, 411.5]) {
        const issues = validateTextDraw(make({ preview: { model: value, vehicleColors: [value, value] } }));

        expect(codesOf(issues)).toEqual([EIssueCode.NUMBER_OUT_OF_RANGE, EIssueCode.NUMBER_OUT_OF_RANGE, EIssueCode.NUMBER_OUT_OF_RANGE]);
        expect(issues[0]?.severity).toBe(ESeverity.WARNING);
      }
    });

    it("should be told with what they are and what the game keeps", () => {
      const issues = validateTextDraw(make({ preview: { model: 32768, vehicleColors: [-32769, 40000] } }));

      expect(issues.map(issue => issue.message)).toEqual([
        "The model of the preview is 32768, and the game keeps a whole number from -32768 to 32767.",
        "The first vehicle color is -32769, and the game keeps a whole number from -32768 to 32767.",
        "The second vehicle color is 40000, and the game keeps a whole number from -32768 to 32767.",
      ]);
    });
  });
});

describe("validateDocument", () => {
  it("should find nothing wrong with an empty document", () => {
    expect(validateDocument(createDocument({ name: "Empty" }))).toEqual([]);
  });

  it("should find nothing wrong with TextDraws the game takes as they are", () => {
    const document = createDocument({ name: "Speedometer", textdraws: makeMany(3, "a") });

    expect(validateDocument(document)).toEqual([]);
  });

  it("should tell the issues with each TextDraw, in the order of the document", () => {
    const document = createDocument({
      name: "Speedometer",
      textdraws: [
        make({ id: "a", name: "gFirst", text: "100~" }),
        make({ id: "b", name: "gSecond" }),
        make({ id: "c", name: "gThird", font: EFont.SPRITE, text: "radar", shadow: 300 }),
      ],
    });

    expect(validateDocument(document).map(issue => [issue.textdrawId, issue.code])).toEqual([
      ["a", EIssueCode.UNMATCHED_TILDE],
      ["c", EIssueCode.SPRITE_WITHOUT_COLON],
      ["c", EIssueCode.NUMBER_OUT_OF_RANGE],
    ]);
  });

  describe("ids and names", () => {
    it("should refuse an id that a TextDraw before it has", () => {
      const document = createDocument({
        name: "Speedometer",
        textdraws: [make({ id: "a", name: "gFirst" }), make({ id: "b", name: "gSecond" }), make({ id: "a", name: "gThird" })],
      });

      expect(validateDocument(document)).toEqual([{
        code: EIssueCode.DUPLICATE_ID,
        severity: ESeverity.ERROR,
        textdrawId: "a",
        message: "A TextDraw before it has the same id, so the editor cannot tell the two apart.",
      }]);
    });

    it("should refuse a name that a TextDraw before it has, whatever their scopes", () => {
      const document = createDocument({
        name: "Speedometer",
        textdraws: [make({ id: "a", name: "gSpeed" }), make({ id: "b", name: "gSpeed", scope: EScope.PLAYER })],
      });

      expect(validateDocument(document)).toEqual([{
        code: EIssueCode.DUPLICATE_NAME,
        severity: ESeverity.ERROR,
        textdrawId: "b",
        message: "A TextDraw before it is named gSpeed too, so the two would be exported as one Pawn variable.",
      }]);
    });

    it("should tell every TextDraw after the first that has the same id or name", () => {
      const document = createDocument({
        name: "Speedometer",
        textdraws: [make({ id: "a", name: "gSpeed" }), make({ id: "a", name: "gSpeed" }), make({ id: "a", name: "gSpeed" })],
      });

      expect(codesOf(validateDocument(document))).toEqual([
        EIssueCode.DUPLICATE_ID,
        EIssueCode.DUPLICATE_NAME,
        EIssueCode.DUPLICATE_ID,
        EIssueCode.DUPLICATE_NAME,
      ]);
    });

    it("should tell names apart by their case, as Pawn does", () => {
      const document = createDocument({
        name: "Speedometer",
        textdraws: [make({ id: "a", name: "gSpeed" }), make({ id: "b", name: "gspeed" })],
      });

      expect(validateDocument(document)).toEqual([]);
    });

    it("should tell of a name no Pawn variable can have with its TextDraw, and of its copy after all the TextDraws", () => {
      const document = createDocument({
        name: "Speedometer",
        textdraws: [make({ id: "a", name: "my hud" }), make({ id: "b", name: "gSpeed" }), make({ id: "c", name: "my hud" })],
      });

      expect(validateDocument(document).map(issue => [issue.code, issue.textdrawId])).toEqual([
        [EIssueCode.INVALID_NAME, "a"],
        [EIssueCode.INVALID_NAME, "c"],
        [EIssueCode.DUPLICATE_NAME, "c"],
      ]);
    });
  });

  describe("how many TextDraws there are", () => {
    it("should take 2048 global TextDraws and 256 per-player ones together", () => {
      const document = createDocument({
        name: "Full",
        textdraws: [...makeMany(2048, "a"), ...makeMany(256, "b", { scope: EScope.PLAYER })],
      });

      expect(validateDocument(document)).toEqual([]);
    });

    it("should refuse 2049 global TextDraws", () => {
      const document = createDocument({ name: "Full", textdraws: makeMany(2049, "a") });

      expect(validateDocument(document)).toEqual([{
        code: EIssueCode.TOO_MANY_GLOBAL_TEXTDRAWS,
        severity: ESeverity.ERROR,
        textdrawId: null,
        message: "There are 2049 global TextDraws, and a server creates 2048 at most.",
      }]);
    });

    it("should refuse 257 per-player TextDraws", () => {
      const document = createDocument({ name: "Full", textdraws: makeMany(257, "a", { scope: EScope.PLAYER }) });

      expect(validateDocument(document)).toEqual([{
        code: EIssueCode.TOO_MANY_PLAYER_TEXTDRAWS,
        severity: ESeverity.ERROR,
        textdrawId: null,
        message: "There are 257 per-player TextDraws, and a server creates 256 for one player at most.",
      }]);
    });

    it("should take 200 sprites and model previews together", () => {
      const document = createDocument({
        name: "Icons",
        textdraws: [
          ...makeMany(100, "a", { font: EFont.SPRITE, text: "hud:radar_impound" }),
          ...makeMany(100, "b", { font: EFont.PREVIEW, scope: EScope.PLAYER }),
          ...makeMany(50, "c"),
        ],
      });

      expect(validateDocument(document)).toEqual([]);
    });

    it("should warn about 201 sprites and model previews together", () => {
      const document = createDocument({
        name: "Icons",
        textdraws: [
          ...makeMany(100, "a", { font: EFont.SPRITE, text: "hud:radar_impound" }),
          ...makeMany(101, "b", { font: EFont.PREVIEW, scope: EScope.PLAYER }),
        ],
      });

      expect(validateDocument(document)).toEqual([{
        code: EIssueCode.TOO_MANY_TEXTURES,
        severity: ESeverity.WARNING,
        textdrawId: null,
        message: "There are 201 sprites and model previews, and the game holds 200 textures at once, so it cannot draw them all while they are all shown.",
      }]);
    });

    it("should tell what there is too much of after what is wrong with the TextDraws", () => {
      const document = createDocument({
        name: "Full",
        textdraws: [...makeMany(2048, "a"), make({ id: "a0", name: "gLast", text: "" })],
      });

      expect(validateDocument(document).map(issue => [issue.textdrawId, issue.code])).toEqual([
        ["a0", EIssueCode.EMPTY_TEXT],
        ["a0", EIssueCode.DUPLICATE_ID],
        [null, EIssueCode.TOO_MANY_GLOBAL_TEXTDRAWS],
      ]);
    });
  });
});

describe("validateName", () => {
  /**
   * @description
   * A document of three TextDraws, two of them global and one per-player
   */
  const DOCUMENT = createDocument({
    name: "Speedometer",
    textdraws: [make({ id: "a", name: "gSpeed" }), make({ id: "b", name: "gFuel", scope: EScope.PLAYER }), make({ id: "c", name: "gGear" })],
  });

  it("should take a name a Pawn variable can have and no other TextDraw has", () => {
    expect(validateName(DOCUMENT, "a", "gRpm")).toEqual([]);
    expect(validateName(DOCUMENT, "b", "_fuel@2")).toEqual([]);
  });

  it("should take the name the TextDraw has already", () => {
    expect(validateName(DOCUMENT, "a", "gSpeed")).toEqual([]);
    expect(validateName(DOCUMENT, "c", "gGear")).toEqual([]);
  });

  it("should refuse a name no Pawn variable can have, as a document does", () => {
    const [issue] = validateDocument(createDocument({ name: "One", textdraws: [make({ id: "a", name: "my hud 1" })] }));

    expect(validateName(DOCUMENT, "a", "my hud 1")).toEqual([issue]);
    expect(issue?.code).toBe(EIssueCode.INVALID_NAME);
    expect(issue?.severity).toBe(ESeverity.ERROR);
  });

  it("should refuse an empty name and a name with a space around it, which it does not take off", () => {
    expect(codesOf(validateName(DOCUMENT, "a", ""))).toEqual([EIssueCode.INVALID_NAME]);
    expect(codesOf(validateName(DOCUMENT, "a", " gRpm "))).toEqual([EIssueCode.INVALID_NAME]);
  });

  it("should refuse the name of a TextDraw that comes after, which a document tells of that one only", () => {
    expect(validateName(DOCUMENT, "a", "gGear")).toEqual([{
      code: EIssueCode.DUPLICATE_NAME,
      severity: ESeverity.ERROR,
      textdrawId: "a",
      message: "Another TextDraw is named gGear too, so the two would be exported as one Pawn variable.",
    }]);
  });

  it("should refuse the name of a TextDraw that comes before, whatever their scopes", () => {
    expect(codesOf(validateName(DOCUMENT, "c", "gSpeed"))).toEqual([EIssueCode.DUPLICATE_NAME]);
    expect(codesOf(validateName(DOCUMENT, "c", "gFuel"))).toEqual([EIssueCode.DUPLICATE_NAME]);
    expect(codesOf(validateName(DOCUMENT, "b", "gSpeed"))).toEqual([EIssueCode.DUPLICATE_NAME]);
  });

  it("should tell names apart by their case, as Pawn does", () => {
    expect(validateName(DOCUMENT, "a", "ggear")).toEqual([]);
    expect(validateName(DOCUMENT, "a", "GGEAR")).toEqual([]);
  });

  it("should check a name for a TextDraw the document does not have yet against all of its TextDraws", () => {
    expect(validateName(DOCUMENT, "new", "gRpm")).toEqual([]);
    expect(validateName(DOCUMENT, "new", "gSpeed").map(issue => [issue.code, issue.textdrawId])).toEqual([[EIssueCode.DUPLICATE_NAME, "new"]]);
  });

  it("should tell both of a name that no variable can have and that another TextDraw has", () => {
    const document = createDocument({ name: "One", textdraws: [make({ id: "a", name: "my hud" }), make({ id: "b", name: "gBox" })] });

    expect(codesOf(validateName(document, "b", "my hud"))).toEqual([EIssueCode.INVALID_NAME, EIssueCode.DUPLICATE_NAME]);
    expect(codesOf(validateName(document, "a", "my hud"))).toEqual([EIssueCode.INVALID_NAME]);
  });

  it("should take any name in a document with no TextDraw, as long as a variable can have it", () => {
    const empty = createDocument({ name: "Empty" });

    expect(validateName(empty, "a", "gFirst")).toEqual([]);
    expect(codesOf(validateName(empty, "a", "new"))).toEqual([EIssueCode.INVALID_NAME]);
  });

  it("should look at the names alone, whatever else is wrong with the document", () => {
    const document = createDocument({ name: "One", textdraws: [make({ id: "a", name: "gA", text: "" }), make({ id: "a", name: "gB", shadow: 999 })] });

    expect(validateName(document, "c", "gC")).toEqual([]);
  });

  it("should leave the document as it is", () => {
    const before = JSON.stringify(DOCUMENT);

    validateName(DOCUMENT, "a", "gGear");

    expect(JSON.stringify(DOCUMENT)).toBe(before);
  });
});
