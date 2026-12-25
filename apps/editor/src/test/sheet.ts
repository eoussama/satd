import type { ISheetChange } from "@satd/dsl";

import { applySheetChanges } from "@satd/dsl";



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
 * Draw a change of a text: something typed, something deleted, or both at once
 *
 * @param draw - The source of numbers
 * @param source - The text
 * @returns The change
 */
export function drawChange(draw: IDraw, source: string): ISheetChange {
  const start = draw.below(source.length + 1);
  const length = draw.pick([0, 0, 0, 1, 1, 2, 8, 40]);

  return { start, end: Math.min(source.length, start + length), text: length > 0 && draw.below(2) === 0 ? "" : draw.pick(TYPED) };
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
