import type { ITextDraw } from "@satd/model";

import type { IArea, IFinding, IGameSource, IPlaced, IReadScreen, ISurface } from "../types/index.ts";

import { encodeText, toSentTextDraw } from "@satd/fonts";
import { CANVAS_HEIGHT, CANVAS_WIDTH, EAlignment, ESeverity, getLuminance, isClickedAround, isTextFont, toChannels, validateDocument } from "@satd/model";
import { findNameIssues } from "@satd/pawn";
import { HUD_AREAS, SMALL_SCREEN } from "../consts/index.ts";
import { writeNumber } from "./number.helper.ts";
import { listSurfaces, placeAll, shareArea } from "./place.helper.ts";



/**
 * @description
 * How far something may stick out, or two texts reach into one another, before it is said, in units of the canvas: less is not seen
 */
const TOLERANCE = 1;

/**
 * @description
 * How solid a color has to be to hide what lies under it, from 0 to 255
 */
const SOLID = 235;

/**
 * @description
 * How much lighter one of two colors has to be than the other for letters to be read, as WCAG counts it. It asks for 3 for large letters: less than this is hardly seen.
 */
const LEAST_CONTRAST = 1.9;

/**
 * @description
 * How high something has to be for a player to hit it with the pointer, in units of the canvas
 */
const LEAST_CLICK = 8;

/**
 * @description
 * How much room a text needs to the edges of what it is laid on, in units of the canvas: less looks as if it did not fit
 */
const LEAST_ROOM = 3.5;

/**
 * @description
 * How near a text may come to what lies beside it on the same panel
 */
const LEAST_GAP = 0.75;

/**
 * @description
 * How many findings of one kind are told one by one
 */
const MOST = 12;

/**
 * @description
 * A text with what it is laid on
 */
interface ILaid {

  /**
   * @description
   * The text
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * Where its letters are
   */
  readonly letters: IArea;

  /**
   * @description
   * What it is laid on
   */
  readonly under: ISurface;
}

/**
 * @description
 * Say that a player would see something wrong
 *
 * @param name - What it is called
 * @param message - What is wrong with it, and what to do
 * @returns The finding
 */
function warn(name: string, message: string): IFinding {
  return { severity: "warning", name, message };
}

/**
 * @description
 * Say that something is nowhere on the screen
 *
 * @param name - What it is called
 * @param x - Where it is across
 * @param y - Where it is down
 * @returns The finding
 */
function tellLost(name: string, x: number, y: number): IFinding {
  return { severity: "error", name, message: `It is off the screen, which is ${CANVAS_WIDTH} wide and ${CANVAS_HEIGHT} high: it is at ${writeNumber(x)}, ${writeNumber(y)}.` };
}

/**
 * @description
 * Check if something is the full part of a bar or of a button that fills up: it has three of its edges where a larger one under it has them
 *
 * @param surface - The one
 * @param surfaces - All there are
 * @returns True if it is, false otherwise
 */
function isFill(surface: ISurface, surfaces: ReadonlyArray<ISurface>): boolean {
  const { area, order } = surface;

  return surfaces.some((other) => {
    const edges = [other.area.x - area.x, other.area.y - area.y, other.area.x + other.area.width - area.x - area.width, other.area.y + other.area.height - area.y - area.height];

    return other.order < order && other.area.width * other.area.height > area.width * area.height && edges.filter(by => Math.abs(by) <= TOLERANCE).length === 3;
  });
}

/**
 * @description
 * Find what a text is laid on: the smallest surface under it that holds the point it is placed by, which is its left end, its middle or its right end as it is aligned
 *
 * @param textdraw - The text
 * @param letters - Where its letters are
 * @param order - Where the text stands in the order of drawing
 * @param grounds - The surfaces of the screen a text can be laid on
 * @returns The surface, or nothing for a text that stands over the world
 */
function findUnder(textdraw: ITextDraw, letters: IArea, order: number, grounds: ReadonlyArray<ISurface>): ISurface | undefined {
  const share = textdraw.alignment === EAlignment.LEFT ? 0.02 : textdraw.alignment === EAlignment.RIGHT ? 0.98 : 0.5;
  const [x, y] = [letters.x + letters.width * share, letters.y + letters.height / 2];

  const before = grounds.filter(({ area, order: own, parts }) => (own < order || parts.has(textdraw.id)) && area.height > letters.height * 0.9);
  const holding = before.filter(({ area }) => x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height);

  // A text that begins beside its panel and reaches onto it is meant to be on it as well.
  return (holding.length > 0 ? holding : before.filter(({ area }) => shareArea(letters, area).width > letters.width * 0.3 && shareArea(letters, area).height > letters.height * 0.5))
    .toSorted((first, second) => first.area.width * first.area.height - second.area.width * second.area.height)[0];
}

/**
 * @description
 * Tell by which edges one area sticks out of another
 *
 * @param inner - The one that is meant to be in the other
 * @param outer - The other
 * @returns The edges, each with how far
 */
function listOver(inner: IArea, outer: IArea): Array<string> {
  return ([["left", outer.x - inner.x], ["right", inner.x + inner.width - outer.x - outer.width], ["top", outer.y - inner.y], ["bottom", inner.y + inner.height - outer.y - outer.height]] as const)
    .filter(([, by]) => by > TOLERANCE)
    .map(([edge, by]) => `${writeNumber(by)} units over its ${edge} edge`);
}

/**
 * @description
 * Tell which edges of a panel a text is too near to. A bar or a button is as high as its text needs, so only what is wide is looked at there.
 *
 * @param textdraw - The text
 * @param letters - Where its letters are
 * @param area - Where the panel is
 * @returns The edges, each with how far it is
 */
function listNear(textdraw: ITextDraw, letters: IArea, area: IArea): Array<string> {
  const hasHeight = area.height > letters.height * 2.5 && area.height > 24;
  const hasWidth = area.width > letters.width + 4 * LEAST_ROOM && area.width > 40;
  const room = [
    ["left", hasWidth && textdraw.alignment === EAlignment.LEFT, letters.x - area.x],
    ["right", hasWidth && textdraw.alignment === EAlignment.RIGHT, area.x + area.width - letters.x - letters.width],
    ["top", hasHeight, letters.y - area.y],
    ["bottom", hasHeight, area.y + area.height - letters.y - letters.height],
  ] as const;

  return room.filter(([, isMeant, by]) => isMeant && by < LEAST_ROOM).map(([edge, , by]) => `${writeNumber(Math.max(0, by))} units from the ${edge} edge`);
}

/**
 * @description
 * Find the texts that touch something else which lies on the same panel above or below them, such as the last row of a list and the button under it
 *
 * @param laid - The texts, each with what it is laid on
 * @param grounds - Everything that lies there beside them
 * @returns What there is to say
 */
function checkGaps(laid: ReadonlyArray<ILaid>, grounds: ReadonlyArray<ISurface>): Array<IFinding> {
  return laid.flatMap(({ letters, textdraw, under }): Array<IFinding> => {
    const middle = letters.y + letters.height / 2;
    const wide = { ...letters, y: letters.y - LEAST_GAP, height: letters.height + 2 * LEAST_GAP };
    const other = grounds.find(({ area, parts }) => {
      const shared = shareArea(wide, area);

      return area !== under.area && !parts.has(textdraw.id) && area.height > 2 && listOver(area, under.area).length === 0 && (middle < area.y || middle > area.y + area.height) && shared.width > 3 && shared.height > 0;
    });

    return other === undefined ? [] : [warn(textdraw.name, `The text touches ${other.name}. Leave 2 units or more between them.`)];
  });
}

/**
 * @description
 * Look at each text with what it is laid on: whether it fits, and whether it can be read there
 *
 * @param laid - The texts, each with what it is laid on
 * @returns What there is to say
 */
function checkTexts(laid: ReadonlyArray<ILaid>): Array<IFinding> {
  return laid.flatMap(({ letters, textdraw, under }): Array<IFinding> => {
    const over = listOver(letters, under.area);
    const near = over.length > 0 ? [] : listNear(textdraw, letters, under.area);
    const [first, second] = [getLuminance(textdraw.color), getLuminance(under.fill)].toSorted((a, b) => b - a) as [number, number];
    const contrast = (first + 0.05) / (second + 0.05);
    const isSolid = toChannels(under.fill).alpha >= 160 && toChannels(textdraw.color).alpha >= 120;

    return [
      ...over.length === 0 ? [] : [warn(textdraw.name, `The text runs ${over.join(" and ")} (${under.name}). It is ${writeNumber(letters.width)} wide and ${writeNumber(letters.height)} high, and there is room for ${writeNumber(under.area.width)} by ${writeNumber(under.area.height)}.`)],
      ...near.length === 0 ? [] : [warn(textdraw.name, `The text is only ${near.join(" and ")} of ${under.name}. 8 to 12 look right.`)],
      ...isSolid && contrast < LEAST_CONTRAST ? [warn(textdraw.name, `The text is hardly seen on ${under.name}: the two colors are about as light as one another (${writeNumber(contrast)} to 1).`)] : [],
    ];
  });
}

/**
 * @description
 * Find the texts that lie over one another
 *
 * @param placed - The TextDraws with their places
 * @returns What there is to say, each pair once
 */
function checkOverlaps(placed: ReadonlyArray<IPlaced>): Array<IFinding> {
  const texts = placed.flatMap(({ letters, textdraw }) => letters === null ? [] : [{ letters, textdraw }]);

  return texts.flatMap(({ letters, textdraw }, index) => texts.slice(index + 1).flatMap((other): Array<IFinding> => {
    const shared = shareArea(letters, other.letters);
    // A text that is there twice on purpose, as for a glow, says the same.
    const isMeant = textdraw.text === other.textdraw.text;
    const share = shared.width * shared.height / Math.max(1, Math.min(letters.width * letters.height, other.letters.width * other.letters.height));

    return isMeant || shared.width <= TOLERANCE * 1.5 || shared.height <= TOLERANCE * 1.5 || share < 0.08
      ? []
      : [warn(other.textdraw.name, `It lies over the text of ${textdraw.name}: the two share ${writeNumber(shared.width)} by ${writeNumber(shared.height)} units.`)];
  }));
}

/**
 * @description
 * Find what does not show: what is off the screen, and what lies whole under something solid that is drawn later
 *
 * @param placed - The TextDraws with their places
 * @param surfaces - What can hide them
 * @param pieces - What comes ready-made, each by the ids of the TextDraws it is made of with what it is called
 * @returns What there is to say, once of each thing that comes ready-made
 */
function checkShown(placed: ReadonlyArray<IPlaced>, surfaces: ReadonlyArray<ISurface>, pieces: ReadonlyMap<string, string>): Array<IFinding> {
  const canvas = { x: 0, y: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT };
  const findings = placed.flatMap(({ bounds, isLost, letters, textdraw }, order): Array<IFinding> => {
    const name = pieces.get(textdraw.id) ?? textdraw.name;
    const area = letters ?? bounds;

    if (isLost) {
      return [tellLost(name, textdraw.position.x, textdraw.position.y)];
    }

    if (area === null || area.width <= 0 || area.height <= 0) {
      return [];
    }

    const shown = shareArea(area, canvas);
    const over = listOver(area, canvas);
    const cover = surfaces.find(({ area: other, fill, order: own, parts }) => own > order && !parts.has(textdraw.id) && toChannels(fill).alpha >= SOLID && listOver(area, other).length === 0 && area.width * area.height < other.width * other.height);

    if (shown.width === 0 || shown.height === 0) {
      return [tellLost(name, area.x, area.y)];
    }

    return [
      // A band over the whole screen is drawn past its edges on purpose.
      ...over.length === 0 || letters === null ? [] : [warn(name, `The text runs off the screen, ${over.join(" and ")}.`)],
      ...cover === undefined ? [] : [warn(name, `It is hidden: ${cover.name} is written after it and lies over it. Write it after ${cover.name}.`)],
    ];
  });

  return findings.filter((finding, index) => findings.findIndex(({ message, name }) => message === finding.message && name === finding.name) === index);
}

/**
 * @description
 * Look at what players can click
 *
 * @param placed - The TextDraws with their places
 * @returns What there is to say
 */
function checkClicks(placed: ReadonlyArray<IPlaced>): Array<IFinding> {
  const clickables = placed.flatMap(({ clickable, textdraw }) => textdraw.selectable ? [{ clickable, textdraw }] : []);

  return clickables.flatMap(({ clickable, textdraw }, index): Array<IFinding> => {
    const meaning = `Its text-size says how much it is: ${isTextFont(textdraw.font) ? "for centered text the height and then the width, for left aligned text the right edge and then the height" : "its width and its height"}.`;

    if (isClickedAround(textdraw)) {
      return [warn(textdraw.name, `Players click it all over the screen, for it has no text-size of its own, and nothing else can be clicked then. ${meaning}`)];
    }

    if (clickable === null || clickable.width < LEAST_CLICK || clickable.height < LEAST_CLICK) {
      const size = clickable === null ? "nothing" : `${writeNumber(clickable.width)} by ${writeNumber(clickable.height)} units`;

      return [warn(textdraw.name, `Players can click ${size} of it, which is hard to hit. ${meaning}`)];
    }

    const other = clickables.slice(index + 1).find(({ clickable: next }) => next !== null && shareArea(clickable, next).width > 2 && shareArea(clickable, next).height > 2);

    return other === undefined ? [] : [warn(textdraw.name, `What can be clicked of it lies under that of ${other.textdraw.name}, so a click there may be told of for the other. Make the second number of its text-size smaller, or move them apart.`)];
  });
}

/**
 * @description
 * Tell of the letters the game has none for, which are not in the text a player sees
 *
 * @param screen - The screen
 * @returns What there is to say
 */
function checkLetters(screen: IReadScreen): Array<IFinding> {
  return screen.document.textdraws.filter(({ font }) => isTextFont(font)).flatMap(({ name, text }): Array<IFinding> => {
    const unknown = [...new Set([...text].filter(letter => letter.charCodeAt(0) > 126 && encodeText(letter).unencodable.length > 0))];

    return unknown.length === 0 ? [] : [{ severity: "error", name, message: `The game has no ${unknown.map(letter => `"${letter}"`).join(", ")} and leaves ${unknown.length === 1 ? "it" : "them"} out. Write the text with the letters of English and of western Europe.` }];
  });
}

/**
 * @description
 * Tell where the screen lies over something the game shows, which may well be meant
 *
 * @param placed - The TextDraws with their places
 * @returns What there is to say
 */
function checkHud(placed: ReadonlyArray<IPlaced>): Array<IFinding> {
  const over = HUD_AREAS
    .filter(([, area]) => placed.some(({ bounds }) => bounds !== null && shareArea(bounds, area).width > 4 && shareArea(bounds, area).height > 4))
    .map(([what]) => what);

  return over.length === 0 ? [] : [{ severity: "note", name: null, message: `The screen lies over ${over.join(", and over ")}. Move it if those are to be seen while it shows. Leave it where it takes the place of everything.` }];
}

/**
 * @description
 * Look at a screen for everything an AI cannot see in its text: what the text says wrong, what the server and the game do not take, and what a player would see is wrong.
 * What matters most comes first.
 *
 * @param screen - The screen
 * @param game - What the server draws with, which says how wide the letters are
 * @returns What there is to say
 */
export function checkScreen(screen: IReadScreen, game: IGameSource): ReadonlyArray<IFinding> {
  const { document, problems } = screen;
  const names = new Map(document.textdraws.map(({ id, name }) => [id, name]));
  const placed = placeAll(document, game);
  const surfaces = listSurfaces(document, placed);
  const pieces = new Map(document.textdraws.flatMap(({ group, id, part }) => {
    const holder = part === undefined ? undefined : document.groups.find(one => one.id === group && one.piece !== undefined);

    return holder === undefined ? [] : [[id, holder.name || holder.id] as const];
  }));
  const shown = checkShown(placed, surfaces, pieces);
  const small = placeAll(document, game, SMALL_SCREEN);
  const shownSmall = checkShown(small, listSurfaces(document, small), pieces).filter(({ name }) => !shown.some(finding => finding.name === name));
  // The full part of a bar is not what a text on the bar is laid on.
  const grounds = surfaces.filter(surface => !isFill(surface, surfaces));
  const laid = placed.flatMap(({ letters, textdraw }, order): Array<ILaid> => {
    const under = letters === null ? undefined : findUnder(textdraw, letters, order, grounds);

    return letters === null || under === undefined ? [] : [{ textdraw, letters, under }];
  });
  const told = [
    ...problems.map(({ column, line, message, severity }) => ({ severity, name: null, message: `Line ${line}, column ${column}: ${message}` })),
    ...[...validateDocument({ ...document, textdraws: document.textdraws.map(toSentTextDraw) }), ...findNameIssues(document.textdraws)].map(({ message, severity, textdrawId }) => ({ severity, name: names.get(textdrawId ?? "") ?? null, message })),
  ];
  const findings: ReadonlyArray<IFinding> = [
    ...told.map((finding): IFinding => ({ ...finding, severity: finding.severity === ESeverity.ERROR ? "error" : "warning" })),
    ...checkLetters(screen),
    ...shown,
    ...shownSmall.map(finding => ({ ...finding, message: `On a screen of ${SMALL_SCREEN.width} by ${SMALL_SCREEN.height}, where boxes reach a little farther: ${finding.message}` })),
    ...checkTexts(laid).slice(0, MOST),
    ...checkOverlaps(placed).slice(0, MOST),
    ...checkGaps(laid, grounds).slice(0, MOST),
    ...checkClicks(placed).slice(0, MOST),
    ...checkHud(placed),
  ];

  return (["error", "warning", "note"] as const).flatMap(severity => findings.filter(finding => finding.severity === severity));
}

/**
 * @description
 * Write what was found for an AI to read
 *
 * @param findings - What was found
 * @returns A line for each, or that there is nothing
 */
export function writeFindings(findings: ReadonlyArray<IFinding>): string {
  return findings.length === 0 ? "Nothing is wrong with it." : findings.map(({ message, name, severity }) => `- ${severity}${name === null ? "" : ` in ${name}`}: ${message}`).join("\n");
}
