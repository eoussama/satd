import type { IDocument, IPicked, IPiece, ITextDraw } from "@satd/model";

import { invariant, isDefined } from "@eoussama/core";
import { createDocument, createTextDraw, EAlignment, EFont, EOwnField, EPieceKind, EPieceValue, EScope, groupMembers, PIECE_SETTINGS, settleGroups } from "@satd/model";



/**
 * @description
 * Gives numbers that look drawn at random and are the same from one run to the next
 */
export interface IRandom {

  /**
   * @description
   * Give a number from 0 up to, and without, 1
   */
  readonly next: () => number;

  /**
   * @description
   * Give a whole number from 0 up to, and without, a limit
   */
  readonly below: (limit: number) => number;

  /**
   * @description
   * Give one of some items
   */
  readonly pick: <T>(items: ReadonlyArray<T>) => T;

  /**
   * @description
   * Tell true as often as a chance from 0 to 1 says
   */
  readonly chance: (chance: number) => boolean;
}

/**
 * @description
 * Make a source of numbers from a seed. The same seed gives the same numbers, so a test that fails can be run again.
 *
 * @param seed - Where the numbers start from
 * @returns The source
 */
export function createRandom(seed: number): IRandom {
  let state = seed >>> 0;

  const next = () => {
    state = (state + 0x6D2B79F5) >>> 0;

    let mixed = state;

    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);

    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
  const below = (limit: number) => Math.floor(next() * limit);

  return {
    next,
    below,
    pick: (items) => {
      const item = items[below(items.length)];

      invariant(isDefined(item), "there is something to pick from");

      return item;
    },
    chance: chance => next() < chance,
  };
}

/**
 * @description
 * Characters a text can hold that a sheet has to take care of: quotes, backslashes, line ends, control characters,
 * the stand-ins of the fonts, halves of surrogate pairs, what a sheet is written in, and letters outside ASCII
 */
const CHARACTERS: ReadonlyArray<string> = ["a", "B", "_", "~", "r", "\"", "\\", "\n", "\r", "\t", " ", "ñ", "¡", "\u0000", "\u001F", "\u007F", "\u00A0", "\u00AD", "\uE0B0", "\uE0FF", "\uD800", "\uDC00", "\uD83D\uDE00", "\u20AC", "$", "{", "}", "/", "*", ";", ":", "#", "'", "é", "\u2028", "\uFEFF", "0", "9", "u", "(", ")"];

/**
 * @description
 * Names a rule can have: words, names that are none, names that come twice, and names that look like something else
 */
const NAMES: ReadonlyArray<string> = ["row", "row", "title", "a-b", "x y", "", "1st", "$x", "box", "ñ", "true", "@group", "row#2", "position"];

/**
 * @description
 * Draw a text
 *
 * @param random - The source of numbers
 * @returns A text of up to 11 characters, of every awkward kind
 */
export function randomText(random: IRandom): string {
  return Array.from({ length: random.below(12) }, () => random.pick(CHARACTERS)).join("");
}

/**
 * @description
 * Draw a TextDraw the model accepts, with every field either left at its default or given an awkward value
 *
 * @param random - The source of numbers
 * @param id - The id of the TextDraw
 * @returns The TextDraw
 */
export function randomTextDraw(random: IRandom, id: string): ITextDraw {
  const float = () => random.pick([0, 1, -1, 0.5, 320, 448, 0.48, 1.12, 0.3, 1e-7, 3.4e38, -3.4e38, 16777217, 0.1, 210.3, random.next() * 1000 - 200, 1e21, 1e-20]);
  const number = () => random.pick([0, 1, -1, 2, 255, 300, 1.5, -128, 1e21, 1e-7, 5e-324, Number.MAX_VALUE, random.below(1000)]);
  const color = () => random.pick([0, 0xFFFFFFFF, 0x000000FF, 0xE1E1E1FF, random.below(0x100000000)]);
  const maybe = <T>(make: () => T): T | undefined => random.chance(0.5) ? make() : undefined;

  return createTextDraw({
    id,
    name: random.pick(NAMES),
    scope: maybe(() => random.pick(Object.values(EScope))),
    text: maybe(() => randomText(random)),
    position: maybe(() => ({ x: float(), y: float() })),
    letterSize: maybe(() => ({ x: float(), y: float() })),
    textSize: maybe(() => ({ x: float(), y: float() })),
    alignment: maybe(() => random.pick(Object.values(EAlignment))),
    color: maybe(color),
    useBox: maybe(() => random.chance(0.5)),
    boxColor: maybe(color),
    shadow: maybe(number),
    outline: maybe(number),
    backgroundColor: maybe(color),
    font: maybe(() => random.pick(Object.values(EFont))),
    proportional: maybe(() => random.chance(0.5)),
    selectable: maybe(() => random.chance(0.5)),
    preview: maybe(() => ({ model: number(), rotation: { x: float(), y: float(), z: float() }, zoom: float(), vehicleColors: [number(), number()] as const })),
  });
}

/**
 * @description
 * Pick some of what stands in a document: groups, and TextDraws of any group
 *
 * @param random - The source of numbers
 * @param document - The document
 * @returns What is picked, at least one TextDraw when there is any
 */
export function randomPicked(random: IRandom, document: IDocument): IPicked {
  const { groups, textdraws } = document;
  const [first, chance] = [textdraws[random.below(textdraws.length)], random.pick([0.1, 0.4, 0.8])];

  return {
    groups: groups.filter(() => random.chance(chance / 2)).map(group => group.id),
    textdraws: textdraws.filter(textdraw => textdraw === first || random.chance(chance)).map(textdraw => textdraw.id),
  };
}

/**
 * @description
 * Draw a document the model accepts: up to seven TextDraws, each under an id no other has, some of them held in groups and those in others
 *
 * @param random - The source of numbers
 * @returns The document
 */
export function randomDocument(random: IRandom): IDocument {
  const ids = new Set<string>();
  const textdraws = Array.from({ length: random.below(8) }, () => {
    let id = random.pick([...NAMES, `id${random.below(5)}`, randomText(random)]);

    while (ids.has(id)) {
      id += "x";
    }

    ids.add(id);

    return randomTextDraw(random, id);
  });

  let document = createDocument({ name: random.chance(0.5) ? "" : randomText(random), textdraws });

  for (let count = random.below(4); count > 0; count--) {
    const id = random.pick([...NAMES, "Group 1", randomText(random)]);

    if (document.groups.every(group => group.id !== id)) {
      document = groupMembers(document, randomPicked(random, document), { id, name: random.chance(0.6) ? id : random.pick(NAMES) });
    }
  }

  return random.chance(0.4) ? randomCopies(random, document) : document;
}

/**
 * @description
 * Draw what a group says that is ready-made
 *
 * @param random - The source of numbers
 * @param toPart - Draws the id of a part
 * @returns What it says
 */
function randomPiece(random: IRandom, toPart: () => string): IPiece {
  const kind = random.pick(Object.values(EPieceKind));
  const number = (): number => Math.fround(random.pick([1, 0.5, 140.1, 66.6, 2.25]));

  const values = Object.fromEntries(PIECE_SETTINGS[kind].map((setting) => {
    switch (setting.kind) {
      case EPieceValue.COLOR:
        return [setting.key, random.pick([setting.initial, 0, 0xFFFFFFFF, 0x112233FF])];

      case EPieceValue.CHOICE:
        return [setting.key, random.pick(setting.choices)];

      case EPieceValue.NUMBER:
        return [setting.key, random.pick([setting.initial, setting.least, setting.most])];

      default:
        return [setting.key, randomText(random)];
    }
  }));

  return {
    kind,
    version: 1,
    place: { x: -number(), y: number() },
    size: { x: number(), y: number() },
    screen: random.pick([{ width: 1920, height: 1080 }, { width: 640, height: 480 }]),
    values,
    without: random.chance(0.3) ? [toPart()].filter(part => part.trim() === part) : [],
    isArranged: random.chance(0.2),
  };
}

/**
 * @description
 * Have some of the groups of a document be copies of a prefab, and some ready-made, with parts of it in them
 *
 * @param random - The source of numbers
 * @param document - The document
 * @returns The document
 */
function randomCopies(random: IRandom, document: IDocument): IDocument {
  const own = Object.values(EOwnField);
  const toPart = (): string => random.pick([...NAMES, "row#2", randomText(random)]);
  const number = (): number => Math.fround(random.pick([0, 1, 0.5, 140.1, -3, 2.25]));

  return settleGroups({
    ...document,
    textdraws: document.textdraws.map(textdraw => random.chance(0.7) ? { ...textdraw, part: toPart(), ...random.chance(0.4) ? { own: own.filter((field, index) => index === 1 || random.chance(0.2)) } : null } : textdraw),
    groups: document.groups.map(group => ({
      ...group,
      ...random.chance(0.4) ? { part: toPart() } : null,
      ...random.chance(0.6)
        ? { copy: { prefab: random.pick(["b1", "p4k9x2", "0f"]), name: randomText(random), version: random.below(1e13), place: { x: number(), y: number() }, scale: { x: number(), y: number() }, without: random.chance(0.3) ? [toPart()].filter(part => part.trim() === part) : [], isArranged: random.chance(0.2) } }
        : random.chance(0.5) ? { piece: randomPiece(random, toPart) } : null,
    })),
  });
}

/**
 * @description
 * Pieces garbage is made of: everything a sheet is written in, whole and broken
 */
const PIECES: ReadonlyArray<string> = ["a", "title", "{", "}", ":", ";", ",", "(", ")", "+", "-", "*", "/", "$x", "$y", "@group", "@name", "@media", "position", "text", "color", "origin", "id", "font", "1", "2.5", ".5", "12px", "#fff", "#12345", "0x12345678", "0xFF", "\"s\"", "\"open", "'q'", "// c", "/* c */", "/* open", "\n", "\n", " ", "  ", "\t", "\r\n", "\r", "red", "true", "center", "!", "\\", "ñ", "\uFEFF", "\uD83D\uDE00", "\uD800", "letter-size", "text-size", "alignment", "use-box", "shadow", "part", "own", "prefab", "prefab-place", "piece", "piece-place", "piece-settings", "\"corner\"", "\u0000"];

/**
 * @description
 * Draw garbage: up to 39 pieces of what a sheet is written in, in no order
 *
 * @param random - The source of numbers
 * @returns The garbage
 */
export function randomGarbage(random: IRandom): string {
  return Array.from({ length: random.below(40) }, () => random.pick(PIECES)).join(random.chance(0.5) ? "" : " ");
}

/**
 * @description
 * Draw a declaration a rule can have, written in one of the ways a sheet allows
 *
 * @param random - The source of numbers
 * @param isBroken - Whether the declaration may be one that cannot be read
 * @returns The declaration, without its semicolon
 */
function randomDeclaration(random: IRandom, isBroken: boolean): string {
  const place = () => random.pick(["0", "8", "12.5", "320", "-4", "0.1", "200.3", "($pad + 2)", "$pad", "(1 + 2 * 3)", "-$pad", "1280"]);
  const color = () => random.pick(["#fff", "#F2C14E", "#00000080", "0x112233FF", "red", "transparent", "$gold", "white"]);
  const whole = [
    () => `text: "${random.pick(["Hello", "~r~Hi", "a \\\"b\\\"", "ñ", "_", ""])}"`,
    () => `position: ${place()} ${place()}`,
    () => `position: ${place()}, ${place()}`,
    () => `letter-size: ${random.pick(["0.3", "0.48", "1"])} ${random.pick(["1.2", "1.12", "7"])}`,
    () => `text-size: ${place()} ${place()}`,
    () => `alignment: ${random.pick(["left", "center", "right"])}`,
    () => `color: ${color()}`,
    () => `box-color: ${color()}`,
    () => `background-color: ${color()}`,
    () => `use-box: ${random.pick(["true", "false"])}`,
    () => `shadow: ${random.pick(["0", "1", "2", "(1 + 1)"])}`,
    () => `outline: ${random.pick(["0", "1"])}`,
    () => `font: ${random.below(6)}`,
    () => `proportional: ${random.pick(["true", "false"])}`,
    () => `selectable: ${random.pick(["true", "false"])}`,
    () => `scope: ${random.pick(["global", "player"])}`,
    () => `preview-model: ${random.pick(["411", "0", "19"])}`,
    () => "preview-rotation: -16 0 -55",
    () => `preview-zoom: ${random.pick(["1", "0.9"])}`,
    () => "preview-vehicle-colors: 6 1",
    () => `id: "${random.pick(["k1", "k2", "row", "title"])}"`,
  ];
  const broken = [() => "position: 5", () => "colour: red", () => "position: 8 + 4 2", () => "color: #12", () => "text: \"open", () => "shadow", () => "alignment: 2", () => "position: 1 (2", () => "text-size: 5 bad"];

  return random.pick(isBroken ? [...whole, ...broken] : whole)();
}

/**
 * @description
 * Draw a rule, on one line or on several, with or without a comment above it
 *
 * @param random - The source of numbers
 * @param indent - What its lines are indented by
 * @param ending - What ends a line in the sheet
 * @param isBroken - Whether its declarations may be ones that cannot be read, and its closing brace missing
 * @returns The rule, with no line end after it
 */
function randomRule(random: IRandom, indent: string, ending: string, isBroken: boolean): string {
  const name = random.pick(["row", "row", "title", "back", "hint", "a-b", "\"x y\"", "\"\"", "box", "quit"]);
  const declarations = Array.from({ length: random.below(5) }, () => randomDeclaration(random, isBroken));

  if (random.chance(0.25)) {
    return `${indent}${name} { ${declarations.map(declaration => `${declaration};`).join(" ")}${declarations.length > 0 ? " " : ""}}${random.chance(0.2) ? " // note" : ""}`;
  }

  const lines = declarations.map(declaration => `${indent}  ${declaration}${random.chance(0.9) ? ";" : ""}${random.chance(0.15) ? " // why" : ""}`);
  const comment = random.chance(0.2) ? [`${indent}// about ${name}`] : [];
  const close = isBroken && random.chance(0.1) ? [] : [`${indent}}`];

  return [...comment, `${indent}${name} {`, ...lines, ...close].join(ending);
}

/**
 * @description
 * Draw a group, with an origin, declarations it shares, rules and groups
 *
 * @param random - The source of numbers
 * @param indent - What its lines are indented by
 * @param ending - What ends a line in the sheet
 * @param isBroken - Whether what stands in it may be broken, and its closing brace missing
 * @param depth - How many groups stand around it
 * @returns The group, with no line end after it
 */
function randomGroup(random: IRandom, indent: string, ending: string, isBroken: boolean, depth: number): string {
  const shared = Array.from({ length: random.below(3) }, () => random.pick([
    `origin: ${random.pick(["200", "200.5", "10", "-30"])} ${random.pick(["140", "0.1", "20"])}`,
    "shadow: 1",
    "letter-size: 0.3 1.2",
    "alignment: center",
    "font: 2",
    "text-size: 240 12",
    "color: $gold",
    "outline: 1",
    "scope: player",
    ...random.chance(0.1) ? ["id: \"g1\""] : [],
  ]));
  const note = random.chance(0.2) ? [`${indent}  // in ${depth}`] : [];
  const members = Array.from({ length: random.below(4) }, () =>
    depth < 2 && random.chance(0.25) ? randomGroup(random, `${indent}  `, ending, isBroken, depth + 1) : randomRule(random, `${indent}  `, ending, isBroken));
  const name = random.chance(0.6) ? ` ${random.pick(["panel", "menu", "\"my group\""])}` : "";

  if (depth === 0 && random.chance(0.1)) {
    return `@group${name} { ${random.pick(["origin: 10 20; ", "", "color: red; "])}row { position: 1 2; } ${random.chance(0.5) ? "/* here */ last { } " : ""}}${random.chance(0.3) ? " title { }" : ""}`;
  }

  const close = isBroken && random.chance(0.1) ? [] : [`${indent}}`];

  return [`${indent}@group${name} {`, ...shared.map(declaration => `${indent}  ${declaration};`), ...note, ...(members.length > 0 ? [""] : []), members.join(`${ending}${ending}`), ...close].join(ending);
}

/**
 * @description
 * Draw a sheet as a person writes one: named values, rules and groups, comments, rules on one line,
 * semicolons left out, and lines that end one way or the other.
 * A sheet that may not be broken parses with no error. Two of its rules may write the same id.
 *
 * @param random - The source of numbers
 * @param isBroken - Whether the sheet may hold lines that cannot be read and blocks that are not closed
 * @returns The text of the sheet
 */
export function randomSheet(random: IRandom, isBroken: boolean = false): string {
  const ending = random.pick(["\n", "\n", "\n", "\r\n"]);
  const blocks = [`$pad: 8;${ending}$gold: #F2C14E; // gold`];

  if (random.chance(0.3)) {
    blocks.unshift("@name \"Menu\";");
  }

  for (let count = random.below(5); count > 0; count--) {
    if (random.chance(0.1)) {
      blocks.push(`$more${count}: ${count}; // more ${count}`);
    }

    blocks.push(random.chance(0.35) ? randomGroup(random, "", ending, isBroken, 0) : randomRule(random, "", ending, isBroken));
  }

  return `${blocks.join(`${ending}${ending}`)}${random.chance(0.9) ? ending : ""}`;
}
