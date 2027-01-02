import type { IGroup, IPalette, ITextDraw, TColor } from "@satd/model";
import type { IPawnIssue, TAccentStyle, TPawnIssueCode } from "@satd/pawn";

import type { IExportSettings } from "../types/export.type.ts";
import type { IScript, IScriptIssue } from "../types/script.type.ts";

import { t } from "@satd/language";
import { createPawnIssue, EAccentStyle, encodeCp1252, EPawnIssueCode, EVariableShape, exportPawn } from "@satd/pawn";
import { describeUnknown, listThings, showHidden } from "../character/describe.helper.ts";
import { INCLUDE_NAMES } from "../consts/include-name.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { toSentTextDraw } from "../textdraw/sent.helper.ts";
import { isIncludeName, withOwnNames, withOwnOptions } from "./include-name.helper.ts";
import { hasHome } from "./options.helper.ts";
import { toExportOptions } from "./package.helper.ts";



/**
 * @description
 * What only tells where the code goes by a script and where it leaves it. All of it is written as it is meant.
 */
const QUIET_CODES: ReadonlySet<TPawnIssueCode> = new Set([EPawnIssueCode.ADDED_TEXTDRAW, EPawnIssueCode.SHARED_VARIABLE, EPawnIssueCode.UNDECLARED_VARIABLE, EPawnIssueCode.SCRIPT_NAMES]);

/**
 * @description
 * What tells of a TextDraw that it does not have a name of the script the others are written under the names of
 */
const OTHER_CODES: ReadonlySet<TPawnIssueCode> = new Set([EPawnIssueCode.ADDED_TEXTDRAW, EPawnIssueCode.ARRAY_FULL]);

/**
 * @description
 * Say of the code that was written what the pawn package says, in words that name a character that does not show.
 * Of a character the game does not have it also says what comes nearest to it.
 *
 * @param issues - What the package says
 * @param textdraws - The TextDraws that were written
 * @returns The same, in those words
 */
function toSaid(issues: ReadonlyArray<IPawnIssue>, textdraws: ReadonlyArray<ITextDraw>): Array<IPawnIssue> {
  const texts = new Map(issues.length === 0 ? [] : textdraws.map(({ id, text }) => [id, text]));

  return issues.map((issue) => {
    const unknown = issue.code === EPawnIssueCode.UNENCODABLE_CHARACTER ? describeUnknown(texts.get(issue.textdrawId ?? "") ?? "") : null;

    return { ...issue, message: unknown ?? showHidden(issue.message) };
  });
}

/**
 * @description
 * Check if a TextDraw was imported from the script, and is not a copy of one that was
 *
 * @param id - The id of the TextDraw
 * @param settings - How the project is exported, with what is remembered of the script
 * @returns True if it was, false for one that was added since
 */
function isFromScript(id: string, settings: IExportSettings): boolean {
  const home = Object.hasOwn(settings.read, id) ? settings.read[id]?.home : undefined;

  return home?.isCopy === false;
}

/**
 * @description
 * Tell of the names in the code that only the script has it goes back into. Those of the includes are none of them.
 *
 * @param names - The names the code has and does not declare
 * @returns What is to be told, nothing when the code has no such name
 */
function tellNames(names: ReadonlyArray<string>): Array<IPawnIssue> {
  const own = names.filter(name => !isIncludeName(name));

  return own.length === 0 ? [] : [createPawnIssue(EPawnIssueCode.SCRIPT_NAMES, t("export.theCodeTakesOwnFromItsScript", { own: listThings(own) }))];
}

/**
 * @description
 * Write TextDraws as Pawn code, the way a project is exported. A text is written as what a player is to see of it,
 * for SA-MP and for open.mp alike: with no spaces at its end, and never empty.
 * A variable or a function whose name the includes of a script have is written under another, which is told.
 * Under the names of a script they are the script's own, and only what was added gets one here.
 *
 * @param textdraws - The TextDraws, in the order of the document
 * @param settings - How the project is exported
 * @param design - Every TextDraw of the document, when not all of them are written
 * @param groups - The groups of the document, whose names are written over what is in them, none unless given
 * @param palettes - The palettes of the document, by whose names the colors can be written, none unless given
 * @param hoverColor - The color what a player points at takes, which the code that shows the screen to a player starts the selecting with
 * @returns The code, what there is to say of it, where each TextDraw is in the code, and what it calls the colors it has by their names
 */
export function writeScript(textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings, design: ReadonlyArray<ITextDraw> = textdraws, groups: ReadonlyArray<IGroup> = [], palettes: ReadonlyArray<IPalette> = [], hoverColor: TColor = DEFAULT_HOVER_COLOR): IScript {
  const { paletteColors, variables } = settings.pawn;
  const sent = textdraws.map(toSentTextDraw);
  const isOfScript = variables === EVariableShape.SCRIPT && hasHome(design, settings);
  const named = variables === EVariableShape.ARRAY || isOfScript ? { textdraws: sent, issues: [] } : withOwnNames(sent);
  const own = withOwnOptions(settings.pawn, sent);
  const hasNames = paletteColors === EPaletteColors.NAMES;
  // What a script has for a TextDraw goes by all of them, and so does what no color can be called.
  const whole = isOfScript || hasNames ? withOwnNames(design).textdraws : textdraws;
  const { code, defined, issues, names, places } = exportPawn(named.textdraws, { ...toExportOptions(settings, textdraws, whole, groups, palettes), ...own.names, hoverColor, taken: hasNames ? [...INCLUDE_NAMES] : [] });
  const others = issues.filter(({ code: about }) => OTHER_CODES.has(about));
  const renamed = others.filter(({ textdrawId }) => isFromScript(textdrawId ?? "", settings)).length;
  const said = [...own.issues, ...named.issues, ...isOfScript ? tellNames(names) : [], ...toSaid(issues, textdraws)];

  return {
    code,
    issues: said.map((issue): IScriptIssue => QUIET_CODES.has(issue.code) ? { ...issue, severity: null } : issue),
    added: isOfScript ? others.length - renamed : null,
    renamed,
    places: new Map(places.map(({ textdrawId, lines }) => [textdrawId, lines])),
    defined,
  };
}

/**
 * @description
 * Make what a file of code holds. Code whose accented letters are written as they are needs a file saved as Windows-1252,
 * where each is the one byte the game is to receive, and is given as those bytes. Any other code is the same in every encoding,
 * but for the name of a group in a comment, and is given as a text. So is code that holds a character Windows-1252 does not have, which only comes from imported code.
 *
 * @param source - The code
 * @param accents - How the code writes accented letters
 * @returns What the file holds
 */
export function toScriptContent(source: string, accents: TAccentStyle): BlobPart {
  const [, bytes] = accents === EAccentStyle.RAW ? encodeCp1252(source) : [null, null];

  return bytes === null ? source : new Uint8Array(bytes);
}
