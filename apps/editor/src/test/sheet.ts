import type { ISheetChange } from "@satd/dsl";
import type { IDocument, INamedColor, IPalette, ITextDraw } from "@satd/model";

import { applySheetChanges } from "@satd/dsl";
import { createDocument, createTextDraw, groupMembers, moveMembers, renameGroup, settleColors, ungroupMembers } from "@satd/model";



/**
 * @description
 * Gives numbers that look drawn at random and are the same from one run to the next
 */
export interface IDraw {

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
}

/**
 * @description
 * Make a source of numbers from a seed. The same seed gives the same numbers, so a test that fails can be run again.
 *
 * @param seed - Where the numbers start from
 * @returns The source
 */
export function createDraw(seed: number): IDraw {
  let state = seed >>> 0;

  const below = (limit: number): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;

    return Math.floor((state ^ (state >>> 13)) % 65521 / 65521 * limit);
  };

  return { below: limit => Math.max(0, below(limit)), pick: items => items[Math.max(0, below(items.length))]! };
}

/**
 * @description
 * A sheet as a person writes one: named values, groups in groups, comments of both kinds, rules on one line, names that are no words,
 * a name that comes twice, an id, arithmetic, and lines that cannot be read
 */
export const WRITTEN_SHEET = `// The bank of the city.
@name "Bank";

$gold: #F2C14E;   // the titles
$row: 18;
$broken: ;
$twice: ($row * 2);

/* A clock, on its own.
   It ticks. */
clock {
  text: "12:00";
  position: 577 24;
  color: $gold;
}

// The panel, and all that is in it.
@group panel {
  origin: 200.5 140;
  shadow: 1; // for all of them

  // The box behind it.
  back {
    letter-size: 0.48 7;
    text-size: 240 0;
    use-box: true;
    box-color: 0x000000B4;
  }

  title {
    text: "Bank";
    position: 8 4;      // inside the box
    color: $gold;
  }

  @group body {
    origin: 8 26;
    letter-size: 0.25 1;

    balance { text: "Balance: ~g~$1,500"; }
    debt { text: "Debt: ~r~$200"; position: 0 $row; color: #EF4; }
    "my row" { text: "\\"Quoted\\""; position: 0 ($row * 2); colour: red; }
  }

  row {
    text: "First";
    outline: $nothing
  }
}

@group {
  row { text: "Second"; }
  row { text: "Third"; id: "third"; }
}

car {
  font: 5;
  position: 100;
  text-size: 120 90;
  preview-model: 411;
  preview-rotation: -16 0 -55;
}
`;

/**
 * @description
 * The same sheet with two palettes, each of which has an ink, colors that follow one by its name, by a name of its own, with an alpha and out of a group,
 * a color that cannot be read, and a name that does not say of which palette it is
 */
export const PAINTED_SHEET = [
  ["$gold: #F2C14E;   // the titles", "@palette \"Los Santos\" {\n  $amber: #F2C14E; // warm\n  $ink: 0x10141FE0;\n\n  // Not sure of this one.\n  $half: #12;\n}\n\n@palette Shop { $ink: red; $mint: #5FD3A1; }\n\n$gold: $amber;   // the titles"],
  ["  position: 577 24;\n  color: $gold;", "  position: 577 24;\n  color: $amber;"],
  ["box-color: 0x000000B4;", "box-color: $Los_Santos.ink 180;"],
  ["position: 8 4;      // inside the box\n    color: $gold;", "position: 8 4;      // inside the box\n    color: $gold 200;"],
  ["letter-size: 0.25 1;\n", "letter-size: 0.25 1;\n    color: $Shop.ink;\n"],
  ["color: #EF4;", "color: $mint;"],
  ["outline: $nothing", "color: $ink"],
].reduce((source, [before = "", after = ""]) => source.replace(before, () => after), WRITTEN_SHEET);

/**
 * @description
 * What is typed into a sheet by a test: letters, pieces of lines, whole lines, and what opens and closes things
 */
const TYPED: ReadonlyArray<string> = [
  "a",
  "1",
  " ",
  "\n",
  ";",
  ":",
  "{",
  "}",
  "\"",
  "#",
  "$",
  "//",
  "/*",
  "*/",
  "(",
  ")",
  "-",
  "\n  shadow: 2;\n",
  "position: 1 2;",
  "\nnew {\n  text: \"New\";\n}\n",
  "row { }",
  "\n@group more {\n  origin: 1 1;\n  row { }\n}\n",
  "origin: 4 4;",
  "$row",
  "id: \"row\";",
  "// note\n",
  "/* note */",
  "@name \"Other\";",
];

/**
 * @description
 * What is typed into a sheet that has palettes besides
 */
const PAINTED: ReadonlyArray<string> = ["$amber", "$ink", "$Shop.ink", "$Shop.", " 128", ": $amber;", "\n  $new: #ABC;\n", "\n  $gold: red;\n", "\n@palette Bank {\n  $ink: blue;\n}\n", "@palette ", "color: $mint 5;"];

/**
 * @description
 * What something in a sheet starts or ends with: a change right there changes what the text means, where most others change a letter of a word
 */
const EDGE = /[{};:\n"$#@]/g;

/**
 * @description
 * Draw a change of a text: something typed, something deleted, or both at once. Two in three are where something starts or ends.
 *
 * @param draw - The source of numbers
 * @param source - The text
 * @returns The change
 */
export function drawChange(draw: IDraw, source: string): ISheetChange {
  const edges = draw.below(3) === 0 ? [] : [...source.matchAll(EDGE)].map(({ index }) => index + draw.below(2));
  const start = edges.length === 0 ? draw.below(source.length + 1) : draw.pick(edges);
  const length = draw.pick([0, 0, 0, 1, 1, 2, 8, 40]);
  const typed = source.includes("@palette") && draw.below(3) === 0 ? PAINTED : TYPED;

  return { start, end: Math.min(source.length, start + length), text: length > 0 && draw.below(2) === 0 ? "" : draw.pick(typed) };
}

/**
 * @description
 * Make a change to a text
 *
 * @param source - The text
 * @param change - The change
 * @returns The changed text
 */
export function applyChange(source: string, change: ISheetChange): string {
  return applySheetChanges(source, [change]);
}

/**
 * @description
 * Draw something that is done to the palettes of a document, or to what follows them: a color of another name or value, one that is new or gone,
 * a palette that comes, goes or is called otherwise, and a TextDraw that is given a color of one
 *
 * @param draw - The source of numbers
 * @param document - The document
 * @param fresh - A name and an id nothing of the document has
 * @returns The document after it, whose colors are what the palettes say
 */
export function drawPalettes(draw: IDraw, document: IDocument, fresh: string): IDocument {
  const { palettes, textdraws } = document;
  const palette = palettes[draw.below(palettes.length)];
  const color = palette?.colors[draw.below(palette.colors.length)];
  const made: IPalette = { id: fresh, name: draw.pick(["Shop", "Bank", fresh]), colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { id: "ink", name: "ink", color: 0xFF }] };
  const paint = (next: ReadonlyArray<IPalette>): IDocument => settleColors(document, { ...document, palettes: next });
  const repaint = (change: (known: IPalette) => IPalette): IDocument => paint(palettes.map(known => known === palette ? change(known) : known));

  if (palette === undefined || color === undefined) {
    return paint([...palettes, made]);
  }

  switch (draw.below(8)) {
    case 0:
      return paint([...palettes, made]);

    case 1:
      return paint(palettes.filter(known => known !== palette));

    case 2:
      return repaint(known => ({ ...known, name: draw.pick(["Shop", "Bank", "Los Santos"]) }));

    case 3:
      return repaint(known => ({ ...known, colors: known.colors.map(other => other === color ? { ...other, name: fresh } : other) }));

    case 4:
      return repaint(known => ({ ...known, colors: known.colors.map(other => other === color ? { ...other, color: 0x123456FF } : other) }));

    case 5:
      return repaint(known => ({ ...known, colors: known.colors.filter(other => other !== color) }));

    case 6:
      return repaint(known => ({ ...known, colors: [...known.colors, { id: fresh, name: fresh, color: 0xABCDEFFF }] }));

    default: {
      const named: INamedColor = { palette: palette.id, color: color.id, ...draw.below(2) === 0 ? { alpha: 77 } : null };
      const index = draw.below(textdraws.length);

      return settleColors(document, { ...document, textdraws: textdraws.map((textdraw, place) => place === index ? { ...textdraw, named: { ...textdraw.named, [draw.pick(["color", "boxColor"])]: named } } : textdraw) });
    }
  }
}

/**
 * @description
 * Fields a TextDraw is given on the canvas: a place, a side, a font, a color and a text, some of which a sheet has already
 */
const SET: ReadonlyArray<Partial<ITextDraw>> = [
  { position: { x: 12.5, y: 300 } },
  { position: { x: 208.5, y: 144 } },
  { textSize: { x: 300, y: 20 } },
  { alignment: 2 },
  { alignment: 1, font: 3 },
  { font: 5 },
  { color: 0xE1E1E1FF },
  { color: 0xF2C14EFF, shadow: 0 },
  { shadow: 2 },
  { useBox: true },
  { useBox: false },
  { text: "Say \"hi\"" },
];

/**
 * @description
 * Draw something that is done to a document on the canvas: values that are set, a TextDraw that is made, deleted, renamed or put elsewhere
 * in the order, a group that is made, taken apart, renamed or gets another TextDraw, or another name for the document
 *
 * @param draw - The source of numbers
 * @param document - The document
 * @param fresh - A name and an id nothing of the document has
 * @returns The document after it
 */
export function drawDocument(draw: IDraw, document: IDocument, fresh: string): IDocument {
  const textdraws = [...document.textdraws];
  const index = draw.below(textdraws.length);
  const current = textdraws[index];
  const added = createTextDraw({ id: fresh, name: draw.pick([fresh, "row", "my new"]), outline: draw.below(2), position: { x: 5, y: 9 } });

  if (current === undefined) {
    return createDocument({ ...document, textdraws: [added] });
  }

  switch (draw.below(13)) {
    case 0: {
      textdraws.splice(draw.below(textdraws.length + 1), 0, added);
      break;
    }

    case 1: {
      textdraws.splice(index, 1);
      break;
    }

    case 2: {
      textdraws.splice(index, 1);
      textdraws.splice(draw.below(textdraws.length + 1), 0, current);
      break;
    }

    case 3: {
      textdraws[index] = { ...current, id: draw.pick([fresh, current.id]), name: fresh };
      break;
    }

    case 4: {
      return createDocument({ ...document, name: draw.pick(["Shop", "Bank", ""]), textdraws });
    }

    case 5: {
      return groupMembers(document, { groups: document.groups.filter(() => draw.below(3) === 0).map(group => group.id), textdraws: textdraws.filter(() => draw.below(2) === 0).map(({ id }) => id) }, { id: fresh, name: draw.pick([fresh, "", "Group 1"]) });
    }

    case 6: {
      return ungroupMembers(document, document.groups.filter(() => draw.below(2) === 0).map(group => group.id));
    }

    case 7: {
      const group = document.groups[draw.below(document.groups.length)];

      return group === undefined ? document : renameGroup(document, group.id, { id: draw.pick([fresh, group.id]), name: fresh });
    }

    case 8: {
      const isInGroup = document.groups.length > 0 && draw.below(2) === 0;

      return moveMembers(document, { groups: [], textdraws: [current.id] }, { scope: current.scope, group: isInGroup ? draw.pick(document.groups).id : null, above: null });
    }

    default: {
      textdraws[index] = createTextDraw({ ...current, ...draw.pick(SET) });
    }
  }

  return createDocument({ ...document, textdraws });
}
