import type { IDocument, INamedColor, IPalette, ITextDraw } from "@satd/model";

import type { ISheetRange, TSheetEdit, TSheetSetFields } from "../src/index.ts";
import type { IRandom } from "./fixtures/random.fixture.ts";

import { canGroup, createTextDraw, EAlignment, EFont, EScope, groupMembers, listGroupsAround, parseDocument, renameGroup, serializeDocument, settleColors, settleGroups, ungroupMembers } from "@satd/model";
import { describe, expect, it } from "vitest";

import { applySheetChanges, editSheet, ESheetEditKind, ESheetProperty, formatSheetName, nameSheetPalettes, orderSheetPalettes, parseSheet, parseSheetColor, printSheet, SHEET_PROPERTY_SPECS, tokenizeSheet } from "../src/index.ts";
import { createRandom, randomDocument, randomGarbage, randomPicked, randomSheet, randomText } from "./fixtures/random.fixture.ts";



/**
 * @description
 * Check that a stretch lies in a text, and take its characters
 *
 * @param source - The text
 * @param range - The stretch
 * @returns The characters of the stretch
 */
function slice(source: string, range: ISheetRange): string {
  expect(range.start).toBeGreaterThanOrEqual(0);
  expect(range.end).toBeGreaterThanOrEqual(range.start);
  expect(range.end).toBeLessThanOrEqual(source.length);

  return source.slice(range.start, range.end);
}

/**
 * @description
 * Check that everything a sheet tells of where things stand points at exactly what it claims:
 * its problems, its rules, its groups, its palettes, its declarations, their values and its definitions
 *
 * @param source - The text of the sheet
 */
function expectPlaces(source: string): void {
  const { document, outline, problems } = parseSheet(source);

  for (const problem of problems) {
    const before = source.slice(0, problem.offset).split(/\r\n|[\r\n]/);

    expect(problem.length).toBeGreaterThanOrEqual(1);
    expect(problem.offset + problem.length).toBeLessThanOrEqual(source.length);
    expect([problem.line, problem.column]).toEqual([before.length, (before.at(-1) ?? "").length + 1]);
  }

  expect(problems.map(problem => problem.offset)).toEqual(problems.map(problem => problem.offset).toSorted((first, second) => first - second));
  expect(outline.rules.map(rule => [rule.id, rule.name])).toEqual(document.textdraws.map(textdraw => [textdraw.id, textdraw.name]));
  expect(outline.palettes.map(palette => [palette.id, palette.name ?? ""])).toEqual(document.palettes.map(palette => [palette.id, palette.name]));

  for (const palette of outline.palettes) {
    expect(source.charAt(palette.open)).toBe("{");
    expect(slice(source, palette.head)).toMatch(/^@palette/);
    expect(palette.head.start).toBe(palette.start);
    expect(slice(source, palette).endsWith("}")).toBe(palette.closed || slice(source, palette).endsWith("}"));
    expect(palette.definitions.every(({ end, start }) => start > palette.open && end <= palette.end)).toBe(true);
  }

  for (const block of [...outline.rules, ...outline.groups]) {
    const text = slice(source, block);

    expect(source.charAt(block.open)).toBe("{");
    expect(block.open).toBeGreaterThanOrEqual(block.head.end);
    expect(block.head.start).toBe(block.start);
    expect(text.endsWith("}")).toBe(block.closed || text.endsWith("}"));

    for (const declaration of block.declarations) {
      expect(declaration.start).toBeGreaterThan(block.open);
      expect(declaration.end).toBeLessThanOrEqual(block.end);
      expect(declaration.name.start).toBe(declaration.start);
      expect(slice(source, declaration.name)).toBe(declaration.property ?? slice(source, declaration.name));

      for (const value of declaration.values) {
        const written = slice(source, value);

        expect(value.start).toBeGreaterThan(declaration.name.end);
        expect(value.end).toBeLessThanOrEqual(declaration.end);

        if (value.kind === "number" && value.value !== null && declaration.property !== ESheetProperty.FONT) {
          expect(Number(written) + 0).toBe(value.value);
        }

        if (value.kind === "color" && value.value !== null) {
          expect(parseSheetColor(written)).toBe(value.value);
        }

        if (value.kind === "text") {
          expect(written.startsWith("\"")).toBe(true);
        }

        if (value.kind === "variable") {
          expect(written).toMatch(/^\$\w+(?:\.\w+)?$/);
        }
      }
    }
  }

  for (const rule of outline.rules) {
    const head = slice(source, rule.head);

    expect(head === rule.name || head === formatSheetName(rule.name) || head.startsWith("\"") || parseSheet(source).problems.some(problem => problem.code === "invalid-name")).toBe(true);
  }

  for (const group of outline.groups) {
    expect(slice(source, group.head)).toMatch(/^@/);
    expect(group.rules.every(index => (outline.rules[index]?.start ?? -1) > group.open && (outline.rules[index]?.end ?? Infinity) <= group.end)).toBe(true);
  }

  for (const definition of [...outline.definitions, ...outline.palettes.flatMap(palette => palette.definitions)]) {
    expect(slice(source, definition).startsWith(definition.name)).toBe(true);

    if (definition.value?.kind === "color" && definition.value.value !== null) {
      expect(parseSheetColor(slice(source, definition.value))).toBe(definition.value.value);
    }
  }
}

/**
 * @description
 * Draw fields to set, of every kind
 *
 * @param random - The source of numbers
 * @returns One to three fields with new values
 */
function randomFields(random: IRandom): TSheetSetFields {
  const float = () => random.pick([0, 1, -1, 0.5, 320, 448, 0.48, 1.12, 0.3, 210.3, 16.25, 1280, 440, Math.round(random.next() * 6400) / 10, random.next() * 640]);
  const all: ReadonlyArray<TSheetSetFields> = [
    { scope: random.pick(Object.values(EScope)) },
    { text: random.pick(["New", "_", "a\"b\\c", "ñ ~r~", "", randomText(random)]) },
    { position: { x: float(), y: float() } },
    { letterSize: { x: float(), y: float() } },
    { textSize: { x: float(), y: float() } },
    { alignment: random.pick(Object.values(EAlignment)) },
    { color: random.pick([0xFFFFFFFF, 0xE1E1E1FF, 0x12345678]) },
    { useBox: random.chance(0.5) },
    { boxColor: random.pick([0x80808080, 0xFF]) },
    { shadow: random.pick([0, 1, 2]) },
    { outline: random.pick([0, 1]) },
    { backgroundColor: random.pick([0xFF, 0x11223344]) },
    { font: random.pick(Object.values(EFont)) },
    { proportional: random.chance(0.5) },
    { selectable: random.chance(0.5) },
    { preview: random.pick([{ model: 411 }, { zoom: 0.5 }, { rotation: { x: 1, y: 2, z: 3 } }, { vehicleColors: [1, 2] as const }, { model: 0, zoom: 1 }]) },
  ];

  return Object.assign({}, ...Array.from({ length: 1 + random.below(3) }, () => random.pick(all))) as TSheetSetFields;
}

/**
 * @description
 * Put a TextDraw at a place in the order of a document, in the innermost group that holds both what stands before the place and what stands after it
 *
 * @param document - The document, without the TextDraw
 * @param textdraw - The TextDraw
 * @param place - The place
 * @returns The document with it
 */
function putAt(document: IDocument, textdraw: ITextDraw, place: number): IDocument {
  const [before = [], after = []] = [document.textdraws[place - 1], document.textdraws[place]].map(other => listGroupsAround(document, other?.group ?? null));
  const group = before.filter((id, depth) => id === after[depth]).at(-1) ?? null;

  return settleGroups({ ...document, textdraws: document.textdraws.toSpliced(place, 0, { ...textdraw, group }) });
}

/**
 * @description
 * Draw an edit of the groups of a sheet, and work out the document it asks for
 *
 * @param random - The source of numbers
 * @param document - The document of the sheet
 * @returns The edit and the document with exactly that change, or null when there is nothing to do it to
 */
function randomGroupEdit(random: IRandom, document: IDocument): readonly [edit: TSheetEdit, wanted: IDocument] | null {
  const group = document.groups[random.below(document.groups.length)];

  if (group === undefined || random.chance(0.4)) {
    const picked = randomPicked(random, document);
    let id = random.pick(["Group 1", "panel", "menu"]);

    while (document.groups.some(other => other.id === id)) {
      id += "x";
    }

    const init = { id, name: random.pick([id, "panel", "", "x y"]) };

    return canGroup(document, picked) ? [{ kind: ESheetEditKind.GROUP, group: init, ...picked }, groupMembers(document, picked, init)] : null;
  }

  if (random.chance(0.6)) {
    return [{ kind: ESheetEditKind.UNGROUP, id: group.id }, ungroupMembers(document, [group.id])];
  }

  const name = random.pick(["panel", "", "card 2"]);

  return [{ kind: ESheetEditKind.RENAME_GROUP, id: group.id, name }, renameGroup(document, group.id, { id: group.id, name })];
}

/**
 * @description
 * Draw an edit a sheet can take, and work out the document it asks for
 *
 * @param random - The source of numbers
 * @param document - The document of the sheet
 * @returns The edit and the document with exactly that change, or null when the document has nothing to edit
 */
function randomEdit(random: IRandom, document: IDocument): readonly [edit: TSheetEdit, wanted: IDocument] | null {
  const { textdraws } = document;
  const kind = random.pick([ESheetEditKind.SET, ESheetEditKind.SET, ESheetEditKind.SET, ESheetEditKind.ADD, ESheetEditKind.REMOVE, ESheetEditKind.RENAME, ESheetEditKind.MOVE]);
  const index = random.below(textdraws.length);
  const current = textdraws[index];

  if (kind === ESheetEditKind.ADD) {
    let id = random.pick(["new", "row", "k1", "zz"]);

    while (textdraws.some(textdraw => textdraw.id === id)) {
      id += "x";
    }

    const textdraw = createTextDraw({ id, name: random.pick(["fresh", "row", "x y"]), ...randomFields(random) });
    const place = random.below(textdraws.length + 1);

    return [{ kind, textdraw, index: place }, putAt(document, textdraw, place)];
  }

  if (current === undefined) {
    return null;
  }

  if (kind === ESheetEditKind.SET) {
    const colors = document.palettes.flatMap(palette => palette.colors.map((color): INamedColor => ({ palette: palette.id, color: color.id })));
    const named = () => ({ ...current.named, boxColor: random.chance(0.2) ? undefined : random.pick([...colors, ...colors.map(color => ({ ...color, alpha: 9 }))]) });
    const fields = { ...randomFields(random), ...colors.length > 0 && random.chance(0.4) ? { named: named() } : null };
    const textdraw = createTextDraw({ ...current, ...fields, preview: { ...current.preview, ...fields.preview } });

    return [{ kind, id: current.id, fields }, settleColors(document, { ...document, textdraws: textdraws.with(index, textdraw) })];
  }

  if (kind === ESheetEditKind.REMOVE) {
    return [{ kind, id: current.id }, settleGroups({ ...document, textdraws: textdraws.toSpliced(index, 1) })];
  }

  if (kind === ESheetEditKind.RENAME) {
    const name = random.pick(["renamed", "row", "title", "x y", ""]);

    return [{ kind, id: current.id, name }, { ...document, textdraws: textdraws.with(index, { ...current, name }) }];
  }

  const place = random.below(textdraws.length);

  return [{ kind, id: current.id, index: place }, place === index ? document : putAt({ ...document, textdraws: textdraws.toSpliced(index, 1) }, current, place)];
}

/**
 * @description
 * Draw other palettes for a sheet, and work out the document they ask for: some of its own with other names, colors and places for them,
 * and some new ones, whose names the sheet may have already
 *
 * @param random - The source of numbers
 * @param document - The document of the sheet
 * @returns The edit and the document with exactly that change
 */
function randomPalettesEdit(random: IRandom, document: IDocument): readonly [edit: TSheetEdit, wanted: IDocument] {
  const names = ["amber", "ink", "sky", "gold", "Dim", "pad", "deep", "x", "pad_color", "position"];
  const named = ["Shop", "Los Santos", "Los-Santos", "Bank", "", "Shop 2"];
  const color = () => random.pick([0xF2C14EFF, 0x112233FF, 0xFF, 5]);

  const kept = document.palettes.filter(() => random.chance(0.8)).map((palette): IPalette => {
    const taken = new Set(palette.colors.map(({ name }) => name.toLowerCase()));

    // Each finds a name that no other has, or keeps its own.
    const toName = (name: string): string => {
      const free = random.pick(names);

      return taken.has(free.toLowerCase()) ? name : (taken.add(free.toLowerCase()), free);
    };
    const colors = palette.colors.filter(() => random.chance(0.8)).map(old => ({ ...old, name: random.chance(0.3) ? toName(old.name) : old.name, color: random.chance(0.3) ? color() : old.color }));
    const added = toName("");
    const all = added === "" ? colors : colors.toSpliced(random.below(colors.length + 1), 0, { id: "new", name: added, color: color() });

    return { ...palette, name: random.chance(0.3) ? random.pick(named) : palette.name, colors: random.chance(0.2) ? all.toReversed() : all };
  });

  const added = Array.from({ length: random.below(3) }, (_, index): IPalette => ({ id: `new${index}`, name: random.pick(named), colors: names.filter(() => random.chance(0.3)).map(name => ({ id: `id-${name}`, name, color: color() })) }));
  const palettes = added.reduce((all, palette) => all.toSpliced(random.below(all.length + 1), 0, palette), kept);

  return [{ kind: ESheetEditKind.PALETTES, palettes }, settleColors(document, { ...document, palettes: orderSheetPalettes(document.palettes, palettes) })];
}

/**
 * @description
 * Write random edits into random sheets, and check what a write-back promises of each
 *
 * @param seed - Where the numbers start from
 * @param count - How many sheets to edit
 * @param isBroken - Whether the sheets may be broken
 * @param draw - Draws an edit and what it asks for, which is one of the rules unless given
 * @param hasPalettes - Whether the sheets have palettes, which none has unless given
 * @returns How many of the sheets were printed anew
 */
function expectEdits(seed: number, count: number, isBroken: boolean, draw: typeof randomEdit = randomEdit, hasPalettes: boolean = false): number {
  const random = createRandom(seed);
  let reprinted = 0;

  for (let round = 0; round < count; round++) {
    const source = randomSheet(random, isBroken, hasPalettes);
    const drawn = draw(random, parseSheet(source).document);

    if (drawn !== null) {
      const [edit, asked] = drawn;
      const wanted = nameSheetPalettes(asked);
      const [error, edited] = editSheet(source, [edit]);
      const context = `seed ${seed}, round ${round}: ${JSON.stringify(edit)} in\n${source}`;

      expect(error, context).toBeNull();
      expect(edited?.sheet.document, context).toEqual(wanted);
      expect(applySheetChanges(source, edited?.changes ?? []), context).toBe(edited?.source);
      expect(parseSheet(edited?.source ?? "").document, context).toEqual(wanted);

      reprinted += edited?.reprinted === true ? 1 : 0;
    }
  }

  return reprinted;
}

describe("a printed document", () => {
  it("should parse back as the same document, with no problem, whatever it holds, its palettes under the ids their names give", () => {
    const random = createRandom(20240601);
    let followed = 0;

    for (let round = 0; round < 400; round++) {
      const document = randomDocument(random);
      const printed = printSheet(document);
      const { document: read, problems } = parseSheet(printed);

      expect(problems, printed).toEqual([]);
      expect(read, printed).toEqual(nameSheetPalettes(document));
      expect(nameSheetPalettes(read), printed).toEqual(read);

      followed += document.textdraws.filter(({ named }) => named !== undefined).length;
    }

    expect(followed).toBeGreaterThan(100);
  });

  it("should be a document the model accepts, and print the same way again", () => {
    const random = createRandom(7);

    for (let round = 0; round < 200; round++) {
      const document = randomDocument(random);
      const printed = printSheet(document);

      expect(parseDocument(serializeDocument(document))[0]).toBeNull();
      expect(printSheet(parseSheet(printed).document)).toBe(printed);
      expect(printSheet(document)).toBe(printed);
    }
  });

  it("should hold nothing but characters that can be seen, and line feeds", () => {
    const random = createRandom(99);

    for (let round = 0; round < 200; round++) {
      expect(printSheet(randomDocument(random))).toMatch(/^[\n\u0020-\u007E\u00A1-\u00AC\u00AE-\u00FF]*$/);
    }
  });

  it("should point at exactly what it claims", () => {
    const random = createRandom(31);

    for (let round = 0; round < 100; round++) {
      expectPlaces(printSheet(randomDocument(random)));
    }
  });
});

describe("any string", () => {
  it("should parse without a throw, into a document the model accepts", () => {
    const random = createRandom(1);

    for (let round = 0; round < 1500; round++) {
      const source = randomGarbage(random);
      const { document } = parseSheet(source);
      const [error, saved] = parseDocument(serializeDocument(document));

      expect(error, source).toBeNull();
      expect(saved, source).toEqual(document);
      expect(new Set(document.textdraws.map(textdraw => textdraw.id)).size, source).toBe(document.textdraws.length);
    }
  });

  it("should point at exactly what it claims, however broken it is", () => {
    const random = createRandom(2);

    for (let round = 0; round < 600; round++) {
      expectPlaces(randomGarbage(random));
    }
  });

  it("should give a document whose print parses back as that document", () => {
    const random = createRandom(3);

    for (let round = 0; round < 600; round++) {
      const { document } = parseSheet(randomGarbage(random));
      const again = parseSheet(printSheet(document));

      expect(again.problems).toEqual([]);
      expect(again.document).toEqual(document);
    }
  });

  it("should take apart into pieces that lie in the text, one after the other", () => {
    const random = createRandom(4);

    for (let round = 0; round < 600; round++) {
      const source = randomGarbage(random);
      const { tokens } = tokenizeSheet(source);

      tokens.forEach((token, index) => {
        expect(token.start).toBeGreaterThanOrEqual(tokens[index - 1]?.end ?? 0);
        expect(slice(source, token).length).toBeGreaterThan(0);
        expect(token.kind === "number" ? Number(slice(source, token)) : token.value).toBe(token.value);
      });
    }
  });

  it("should parse without a throw though it is made of the characters of texts", () => {
    const random = createRandom(5);

    for (let round = 0; round < 600; round++) {
      const source = `${randomText(random)}{${randomText(random)}:${randomText(random)}"${randomText(random)}`;

      expect(() => parseSheet(source), JSON.stringify(source)).not.toThrow();
      expectPlaces(source);
    }
  });
});

describe("a sheet as a person writes one", () => {
  it("should parse with no error, and point at exactly what it claims", () => {
    const random = createRandom(11);

    for (let round = 0; round < 300; round++) {
      const source = randomSheet(random);
      const errors = parseSheet(source).problems.filter(problem => problem.severity === 1 && problem.code !== "duplicate-id");

      expect(errors, source).toEqual([]);
      expectPlaces(source);
    }
  });

  it("should point at exactly what it claims when it is broken", () => {
    const random = createRandom(12);

    for (let round = 0; round < 300; round++) {
      expectPlaces(randomSheet(random, true));
    }
  });

  it("should have its colors follow its palettes, and come back from its print as the same document", () => {
    const random = createRandom(15);
    let followed = 0;

    for (let round = 0; round < 400; round++) {
      const source = randomSheet(random, random.chance(0.3), true);
      const { document, problems } = parseSheet(source);
      const [error, saved] = parseDocument(serializeDocument(document));

      expect(error, source).toBeNull();
      expect(saved, source).toEqual(document);
      expect(parseSheet(printSheet(document)), source).toMatchObject({ document, problems: [] });
      expect(problems.filter(({ code }) => code === "ambiguous-variable"), source).toEqual([]);
      expectPlaces(source);

      followed += document.textdraws.filter(({ named }) => named !== undefined).length;
    }

    expect(followed).toBeGreaterThan(100);
  });

  it("should change exactly the field whose value is replaced where the outline says it stands", () => {
    const random = createRandom(13);

    for (let round = 0; round < 300; round++) {
      const source = randomSheet(random);
      const { document, outline } = parseSheet(source);
      const index = random.below(outline.rules.length);
      const shadow = outline.rules[index]?.declarations.findLast(declaration => declaration.property === ESheetProperty.SHADOW)?.values[0];

      if (shadow !== undefined) {
        const changed = parseSheet(`${source.slice(0, shadow.start)}7${source.slice(shadow.end)}`).document;

        expect(changed).toEqual({ ...document, textdraws: document.textdraws.map((textdraw, at) => at === index ? { ...textdraw, shadow: 7 } : textdraw) });
      }
    }
  });

  it("should make as many TextDraws, in the same order and under the same ids, when the values of a declaration cannot be read", () => {
    const random = createRandom(14);
    const typos = ["!!", "12px", "#12", "1e5", "8 - 4", "(1 +", "1)", "$nope", "banana", "rgb(1, 2, 3)", "", ",", "1 2 3 4 5", "50%", "= 5", "::", "@x", "--x"];
    let tried = 0;

    for (let round = 0; round < 400; round++) {
      const source = randomSheet(random);
      const { document, outline } = parseSheet(source);
      const index = random.below(outline.rules.length);
      const declarations = (outline.rules[index]?.declarations ?? []).filter(declaration => declaration.property !== ESheetProperty.ID);
      const values = declarations[random.below(declarations.length)]?.values ?? [];
      const [first] = values;
      const last = values.at(-1);

      if (first !== undefined && last !== undefined) {
        const broken = parseSheet(`${source.slice(0, first.start)}${random.pick(typos)}${source.slice(last.end)}`).document;

        tried++;

        expect(broken.textdraws.map(textdraw => [textdraw.id, textdraw.name]), source).toEqual(document.textdraws.map(textdraw => [textdraw.id, textdraw.name]));
        expect(broken.textdraws.filter((_, at) => at !== index), source).toEqual(document.textdraws.filter((_, at) => at !== index));
      }
    }

    expect(tried).toBeGreaterThan(200);
  });
});

describe("a write-back", () => {
  it("should give the document with exactly the change, in place, for a sheet as a person writes one", () => {
    expect(expectEdits(101, 500, false)).toBe(0);
  });

  it("should give the document with exactly the change for a sheet that is broken", () => {
    expect(expectEdits(202, 500, true)).toBeLessThan(500);
  });

  it("should give the document with exactly the change, in place, when groups are made, taken apart and named", () => {
    expect(expectEdits(606, 1200, false, randomGroupEdit)).toBe(0);
  });

  it("should give the document with exactly the change of its groups for a sheet that is broken", () => {
    expect(expectEdits(707, 500, true, randomGroupEdit)).toBeLessThan(500);
  });

  it("should give the document with exactly the change, in place, when its colors follow palettes", () => {
    expect(expectEdits(111, 800, false, randomEdit, true)).toBe(0);
    expect(expectEdits(112, 400, false, randomGroupEdit, true)).toBe(0);
    expect(expectEdits(113, 300, true, randomEdit, true)).toBeLessThan(300);
  });

  it("should give the document with exactly the palettes that are asked for, in place, however they were changed, for a whole sheet and a broken one", () => {
    expect(expectEdits(121, 1000, false, randomPalettesEdit, true)).toBe(0);
    expect(expectEdits(122, 300, false, randomPalettesEdit)).toBe(0);
    expect(expectEdits(123, 500, true, randomPalettesEdit, true)).toBe(0);
  });

  it("should keep every comment when the palettes are changed, but for those of a palette and of a color that go", () => {
    const random = createRandom(131);
    const list = (source: string) => tokenizeSheet(source).tokens.filter(token => token.kind === "comment").map(token => slice(source, token).replaceAll(/^\/[/*]|\*\/$/g, "").trim()).sort();

    for (let round = 0; round < 400; round++) {
      const source = randomSheet(random, false, true);
      const { document } = parseSheet(source);
      const [edit] = randomPalettesEdit(random, document);
      const palettes = edit.kind === ESheetEditKind.PALETTES ? edit.palettes : [];
      const isKept = document.palettes.every(({ colors, id }) => colors.every(color => palettes.find(palette => palette.id === id)?.colors.some(other => other.id === color.id) === true));

      if (isKept) {
        expect(list(editSheet(source, [edit])[1]?.source ?? ""), source).toEqual(list(source));
      }
    }
  });

  it("should keep every comment, every named value and every rule there is when groups are made and taken apart", () => {
    const random = createRandom(808);
    const list = (source: string, kind: string) => tokenizeSheet(source).tokens.filter(token => token.kind === kind).map(token => slice(source, token).trimEnd()).sort();

    for (let round = 0; round < 600; round++) {
      const source = randomSheet(random);
      const drawn = randomGroupEdit(random, parseSheet(source).document);

      if (drawn !== null) {
        const [, edited] = editSheet(source, [drawn[0]]);
        const context = `round ${round}: ${JSON.stringify(drawn[0])} in\n${source}\ngives\n${edited?.source}`;

        expect(list(edited?.source ?? "", "comment"), context).toEqual(list(source, "comment"));
        expect(edited?.sheet.outline.definitions.map(({ name, value }) => [name, value?.value]), context).toEqual(parseSheet(source).outline.definitions.map(({ name, value }) => [name, value?.value]));
      }
    }
  });

  it("should leave every rule it does not touch as it is written", () => {
    const random = createRandom(303);

    for (let round = 0; round < 200; round++) {
      const source = randomSheet(random);
      const { document, outline } = parseSheet(source);
      const index = random.below(document.textdraws.length);
      const textdraw = document.textdraws[index];

      if (textdraw !== undefined) {
        const [, edited] = editSheet(source, [{ kind: ESheetEditKind.SET, id: textdraw.id, fields: randomFields(random) }]);
        const rule = outline.rules[index] ?? { start: 0, end: 0 };

        expect(edited?.changes.every(change => change.start >= rule.start && change.end <= rule.end), source).toBe(true);
      }
    }
  });

  it("should give the typed text back when a field is set and then set back", () => {
    const random = createRandom(404);

    for (let round = 0; round < 200; round++) {
      const typed = randomSheet(random);
      const { document } = parseSheet(typed);
      const textdraw = document.textdraws[random.below(document.textdraws.length)];
      const property = random.pick([["useBox", !textdraw?.useBox, textdraw?.useBox] as const, ["outline", (textdraw?.outline ?? 0) + 1, textdraw?.outline] as const, ["selectable", !textdraw?.selectable, textdraw?.selectable] as const]);

      if (textdraw !== undefined) {
        const [field, changed, original] = property;
        const [, there] = editSheet(typed, [{ kind: ESheetEditKind.SET, id: textdraw.id, fields: { [field]: changed } }], typed);
        const [, back] = editSheet(there?.source ?? "", [{ kind: ESheetEditKind.SET, id: textdraw.id, fields: { [field]: original } }], typed);

        expect(there?.sheet.document.textdraws.find(candidate => candidate.id === textdraw.id)).toMatchObject({ [field]: changed });
        expect(back?.sheet.document, typed).toEqual(document);
        expect(back?.source.length, typed).toBeLessThanOrEqual(typed.length + SHEET_PROPERTY_SPECS[ESheetProperty.USE_BOX].name.length);
      }
    }
  });

  it("should give the typed text back, byte for byte, when a line it added is no longer needed", () => {
    const random = createRandom(505);

    for (let round = 0; round < 200; round++) {
      const typed = printSheet(randomDocument(random));
      const { document } = parseSheet(typed);
      const textdraw = document.textdraws.find(candidate => !candidate.selectable);

      if (textdraw !== undefined) {
        const [, there] = editSheet(typed, [{ kind: ESheetEditKind.SET, id: textdraw.id, fields: { selectable: true } }], typed);
        const [, back] = editSheet(there?.source ?? "", [{ kind: ESheetEditKind.SET, id: textdraw.id, fields: { selectable: false } }], typed);

        expect(there?.source).not.toBe(typed);
        expect(back?.source).toBe(typed);
      }
    }
  });
});
