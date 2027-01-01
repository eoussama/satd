import { createTextDraw, DEFAULT_TEXTDRAW, ESeverity } from "@satd/model";
import { describe, expect, it } from "vitest";

import { editSheet, ESheetEditKind, parseSheet, printSheet } from "../src/index.ts";



/**
 * @description
 * Write the problems of a sheet as the reference lists them: line and column, length, code and message
 *
 * @param source - The text of the sheet
 * @returns The problems, one line each
 */
function list(source: string): Array<string> {
  return parseSheet(source).problems.map(problem => `${problem.line}:${problem.column} ${problem.length} ${problem.code} ${problem.message}`);
}

describe("the three broken sheets of the reference", () => {
  it("should read the one with a misspelled property, a color too short and a missing semicolon", () => {
    const source = `title {
  text: "Bank of San Andreas";
  position: 320 120;
  aligment: center;
  color: #F2AA4;
  outline: 1
  shadow: 0;
}

hint {
  text: "Press ~k~~PED_SPRINT~";
  position: 320 300;
}
`;

    expect(list(source)).toEqual([
      "4:3 8 unknown-property There is no property \"aligment\". Did you mean \"alignment\"?",
      "5:10 6 invalid-color \"#F2AA4\" is not a color. A color has 3, 4, 6 or 8 hexadecimal digits after the #.",
    ]);
    expect(parseSheet(source).document.textdraws).toEqual([
      createTextDraw({ id: "title", name: "title", text: "Bank of San Andreas", position: { x: 320, y: 120 }, outline: 1, shadow: 0 }),
      createTextDraw({ id: "hint", name: "hint", text: "Press ~k~~PED_SPRINT~", position: { x: 320, y: 300 } }),
    ]);
  });

  it("should read the one with a quote and a brace forgotten", () => {
    const source = `title {
  text: "Bank;
  position: 320 120;

body {
  text: "Balance: ~g~$1,500";
  position: 208 170;
}
`;

    expect(list(source)).toEqual([
      "1:7 1 unclosed-block \"title\" is not closed. It was taken to end before \"body\", on line 5.",
      "2:9 6 unterminated-text This text has no closing quote on its line. It was read up to the end of the line.",
    ]);
    expect(parseSheet(source).document.textdraws).toEqual([
      createTextDraw({ id: "title", name: "title", text: "Bank;", position: { x: 320, y: 120 } }),
      createTextDraw({ id: "body", name: "body", text: "Balance: ~g~$1,500", position: { x: 208, y: 170 } }),
    ]);
  });

  it("should read the one with a group that has six things wrong and no closing brace", () => {
    const source = `$gap: 12;

@group menu {
  origin: 320 150
  letter-size: 0.3 (1.2 / 0);
  position: 4 4;

  resume { text: "Resume"; }
  options { text: "Options"; colour: red; position: 0 $gapp; }
  quit { text: "Quit" alignment: 2; }

footer {
  text: "satd.ouss.es";
  position: 10 430;
}
`;
    const row = { group: "menu", position: { x: 320, y: 150 }, letterSize: { x: 0.3, y: DEFAULT_TEXTDRAW.letterSize.y } };

    expect(list(source)).toEqual([
      "3:13 1 unclosed-block The group \"menu\" is not closed. It was taken to end before \"footer\", on line 12, which starts no further right than it.",
      "5:20 9 non-finite-number (1.2 / 0) does not give a number.",
      "6:3 8 misplaced-property A group has no position. Its origin says where it is.",
      "9:30 6 unknown-property There is no property \"colour\". It is written \"color\".",
      "9:55 5 unknown-variable Nothing defines $gapp. Did you mean $gap?",
      "10:23 9 missing-semicolon A ; is missing before \"alignment\".",
      "10:34 1 invalid-value alignment takes left, center or right. 2 is written center.",
    ]);
    expect(parseSheet(source).problems.map(problem => problem.severity)).toEqual([ESeverity.ERROR, ESeverity.ERROR, ESeverity.ERROR, ESeverity.ERROR, ESeverity.ERROR, ESeverity.WARNING, ESeverity.ERROR]);
    expect(parseSheet(source).document.textdraws).toEqual([
      createTextDraw({ id: "resume", name: "resume", text: "Resume", ...row }),
      createTextDraw({ id: "options", name: "options", text: "Options", ...row }),
      createTextDraw({ id: "quit", name: "quit", text: "Quit", ...row }),
      createTextDraw({ id: "footer", name: "footer", text: "satd.ouss.es", position: { x: 10, y: 430 } }),
    ]);
  });
});

describe("the signs and separators of the reference", () => {
  /**
   * @description
   * Read the values of a position, and tell what came of them
   *
   * @param values - The values as written
   * @returns The codes of the problems, and the position
   */
  function read(values: string): readonly [codes: Array<string>, x: number, y: number] {
    const { document, problems } = parseSheet(`a { position: ${values}; }`);
    const position = document.textdraws[0]?.position ?? { x: Number.NaN, y: Number.NaN };

    return [problems.map(problem => problem.code), position.x, position.y];
  }

  it("should read each line of the table as the table says", () => {
    expect(read("8 -4")).toEqual([[], 8, -4]);
    expect(read("(8 - 4) 1")).toEqual([[], 4, 1]);
    expect(read("8 - 4")).toEqual([["arithmetic-outside-parentheses"], 0, 0]);
    expect(read("8-4")).toEqual([["arithmetic-outside-parentheses"], 0, 0]);
    expect(read("8(4)")).toEqual([["missing-separator"], 8, 4]);
    expect(read("rgb(8, 4, 0) 1")).toEqual([["unknown-function"], 0, 1]);
    expect(read("320, 200")).toEqual([[], 320, 200]);
  });
});

describe("the sheet the reference shows its edits on", () => {
  /**
   * @description
   * The sheet
   */
  const SOURCE = `$gold: #F2C14E;   // the title

@group panel {
  origin: 200 140;

  title {
    text: "Bank";
    position: 8 4;      // inside the box
    color: $gold;
  }

  debt { text: "Debt: ~r~$200"; position: 8 38; }
}
`;

  /**
   * @description
   * Write one edit into the sheet, and tell the lines that changed
   *
   * @param edit - The edit
   * @returns The lines of the new text that the old text does not have, and what the edit changed beyond what it names
   */
  function show(edit: Parameters<typeof editSheet>[1][number]): readonly [lines: Array<string>, effects: Array<string>] {
    const [, edited] = editSheet(SOURCE, [edit]);
    const old = SOURCE.split("\n");

    return [(edited?.source ?? "").split("\n").filter(line => !old.includes(line)), (edited?.effects ?? []).map(effect => `${effect.kind} ${effect.id} ${effect.property}`)];
  }

  it("should change one number when the title is dragged 4 to the right, and keep the comment", () => {
    expect(show({ kind: ESheetEditKind.SET, id: "title", fields: { position: { x: 212, y: 144 } } })).toEqual([["    position: 12 4;      // inside the box"], []]);
  });

  it("should replace the name by the color when the title is given another, and tell that it left its name", () => {
    expect(show({ kind: ESheetEditKind.SET, id: "title", fields: { color: 0xFFD166FF } })).toEqual([["    color: #FFD166FF;"], ["detached title color"]]);
  });

  it("should keep the rule of the debt on one line when it is given an outline", () => {
    expect(show({ kind: ESheetEditKind.SET, id: "debt", fields: { outline: 1 } })).toEqual([["  debt { text: \"Debt: ~r~$200\"; position: 8 38; outline: 1; }"], []]);
  });

  it("should write a TextDraw that is added last after the group, as a plain rule", () => {
    const [, edited] = editSheet(SOURCE, [{ kind: ESheetEditKind.ADD, index: 2, textdraw: createTextDraw({ id: "close", name: "close", text: "X", position: { x: 428, y: 142 } }) }]);

    expect(edited?.source).toBe(`${SOURCE}\nclose {\n  text: "X";\n  position: 428 142;\n}\n`);
  });

  it("should take the line of the debt out when it is removed", () => {
    const [, edited] = editSheet(SOURCE, [{ kind: ESheetEditKind.REMOVE, id: "debt" }]);

    expect(edited?.source).toBe(SOURCE.replace("\n  debt { text: \"Debt: ~r~$200\"; position: 8 38; }\n", ""));
  });

  it("should keep the id of the title when it is renamed, with an id line", () => {
    const [, edited] = editSheet(SOURCE, [{ kind: ESheetEditKind.RENAME, id: "title", name: "heading" }]);

    expect(edited?.source).toContain("  heading {\n    text: \"Bank\";\n    position: 8 4;      // inside the box\n    color: $gold;\n    id: \"title\";\n  }\n");
    expect(edited?.effects).toEqual([{ kind: "adjusted", id: "title", property: "id" }]);
  });
});

describe("the copy of a prefab of the reference", () => {
  it("should be read as one, with its parts and what of them is its own", () => {
    const source = `@group Buy {
  prefab: "Button" "p4k9x2m7qa";
  prefab-version: 1798629482123;
  prefab-place: 200 140;

  buy_back {
    part: "back";
    position: 200 140;
    text-size: 280 0;
    use-box: true;
  }

  buy_label {
    part: "label";
    own: "text, color";
    text: "Buy";
    position: 208 142;
    color: gold;
  }
}
`;
    const { document, problems } = parseSheet(source);

    expect(problems).toEqual([]);
    expect(document.groups[0]?.copy).toEqual({ prefab: "p4k9x2m7qa", name: "Button", version: 1_798_629_482_123, place: { x: 200, y: 140 }, scale: { x: 1, y: 1 }, without: [], isArranged: false });
    expect(document.textdraws.map(({ own, part }) => [part, own])).toEqual([["back", undefined], ["label", ["text", "color"]]]);
  });
});

describe("what comes ready-made in the reference", () => {
  it("should be read as it is, with its parts and what of them was changed by hand", () => {
    const source = `@group "Buy button" {
  piece: button 1;
  piece-place: 200 140 80 24;
  piece-screen: 1920 1080;
  piece-settings: "text" "Buy" "text-color" #FFFFFFFF "color" #2F7DEBFF "corner" 0;

  button_fill {
    part: "button_fill";
    text: "LD_SPAC:white";
    position: 200 140;
    text-size: 80 24;
    color: #2F7DEBFF;
    font: 4;
  }

  button_label {
    part: "button_label";
    own: "outline";
    text: "Buy";
    position: 240 145.875;
    outline: 1;
  }
}
`;
    const { document, problems } = parseSheet(source);

    expect(problems).toEqual([]);
    expect(document.groups[0]?.piece).toEqual({
      kind: "button",
      version: 1,
      place: { x: 200, y: 140 },
      size: { x: 80, y: 24 },
      screen: { width: 1920, height: 1080 },
      values: { "text": "Buy", "text-color": 0xFFFFFFFF, "color": 0x2F7DEBFF, "corner": 0 },
      without: [],
      isArranged: false,
    });
    expect(document.textdraws.map(({ own, part }) => [part, own])).toEqual([["button_fill", undefined], ["button_label", ["outline"]]]);
    expect(printSheet(document)).toBe(source);
  });
});
