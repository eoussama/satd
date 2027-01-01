import type { ICopy, IDocument, IPiece, ISetting, ITextDraw } from "../../src/index.ts";

import { describe, expect, it } from "vitest";

import { clampSetting, createDocument, createPieceValues, createTextDraw, dropLooseSettings, dropTakers, EFont, EMemberKind, EPieceKind, EPieceSetting, EPieceValue, findSetting, getGiven, getSettingKind, getSettingLimits, isPieceSettingUsed, isSettingValue, listTakers, parseDocument, serializeDocument, settleColors, toSettingId, toSettingName, toTakenSettings, withGiven, withPieceSetting, withSettings, withTextDrawSetting } from "../../src/index.ts";



/**
 * @description
 * The palette of the tests
 */
const SHOP = { id: "shop", name: "Shop", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }] };

/**
 * @description
 * A color the copies of the card can have their own of, which follows one of the palette
 */
const ACCENT: ISetting = { id: "accent", name: "Accent", kind: EPieceValue.COLOR, value: 0xF2C14EFF, named: { palette: "shop", color: "gold" } };

/**
 * @description
 * How full the bar of a card is
 */
const STOCK: ISetting = { id: "stock", name: "Stock", kind: EPieceValue.NUMBER, value: 80, min: 0, max: 100 };

/**
 * @description
 * What is sold
 */
const NAME: ISetting = { id: "name", name: "Name", kind: EPieceValue.TEXT, value: "Pistol" };

/**
 * @description
 * A bar whose color and whose number are settings
 */
const BAR: IPiece = {
  kind: EPieceKind.BAR,
  version: 1,
  place: { x: 200, y: 140 },
  size: { x: 120, y: 10 },
  screen: { width: 1920, height: 1080 },
  values: createPieceValues(EPieceKind.BAR, { [EPieceSetting.FULL]: 80, [EPieceSetting.COLOR]: 0xF2C14EFF }),
  named: { [EPieceSetting.COLOR]: { palette: "shop", color: "gold" } },
  without: [],
  isArranged: false,
  settings: { [EPieceSetting.FULL]: "stock", [EPieceSetting.COLOR]: "accent" },
};

/**
 * @description
 * A prefab with a name, a price and a bar, each of which takes settings
 */
const CARD: IDocument = createDocument({
  name: "Card",
  palettes: [SHOP],
  settings: [NAME, ACCENT, STOCK],
  groups: [{ id: "bar", name: "Bar", group: null, piece: BAR }],
  textdraws: [
    createTextDraw({ id: "name", name: "name", text: "Pistol", settings: { text: "name" } }),
    createTextDraw({ id: "price", name: "price", text: "$1,200", color: 0xF2C14EFF, named: { color: { palette: "shop", color: "gold" } }, settings: { color: "accent" } }),
    createTextDraw({ id: "bar_fill", name: "bar_fill", group: "bar", part: "bar_fill", font: EFont.SPRITE, text: "LD_SPAC:white" }),
  ],
});

/**
 * @description
 * A document as it is written
 */
interface IWritten {

  /**
   * @description
   * Its settings
   */
  readonly settings: Array<object>;

  /**
   * @description
   * Its TextDraws
   */
  readonly textdraws: Array<object>;

  /**
   * @description
   * Its groups, each with what it says of what it is
   */
  readonly groups: Array<Readonly<Record<"copy" | "piece", object>>>;
}

/**
 * @description
 * Read a document back once what is written of it was changed
 *
 * @param change - Changes it
 * @returns What was read
 */
function read(change: (written: IWritten) => unknown): IDocument {
  const written = JSON.parse(serializeDocument(CARD)) as IWritten;

  change(written);

  const [error, document] = parseDocument(JSON.stringify(written));

  expect(error).toBeNull();

  return document!;
}

/**
 * @description
 * Find a TextDraw
 *
 * @param document - The document
 * @param id - Its id
 * @returns The TextDraw
 */
function find(document: IDocument, id: string): ITextDraw {
  return document.textdraws.find(textdraw => textdraw.id === id)!;
}

describe("the id of a setting", () => {
  it("should be the word its name gives, and give that name back where it says it", () => {
    expect(["Text color", "Accent", "Price  (€)", "Größe", "3rd", "HP"].map(name => toSettingId(name, []))).toEqual(["text_color", "accent", "price", "gro_e", "_3rd", "hp"]);
    expect(["text_color", "accent", "text_color_2", "_3rd"].map(toSettingName)).toEqual(["Text color", "Accent", "Text color 2", "3rd"]);
  });

  it("should be free among the others, and a word where the name has none", () => {
    expect(toSettingId("Accent", ["accent", "accent_2"])).toBe("accent_3");
    expect(toSettingId("цвет", [])).toBe("setting");
    expect(toSettingId("", ["setting"])).toBe("setting_2");
  });
});

describe("a value of a setting", () => {
  it("should be of its kind", () => {
    expect([1, 0xFFFFFFFF, -1, 1.5, 2 ** 32, "1"].map(value => isSettingValue(EPieceValue.COLOR, value))).toEqual([true, true, false, false, false, false]);
    expect([1, -1, 1.5, Infinity, "1", null].map(value => isSettingValue(EPieceValue.NUMBER, value))).toEqual([true, true, true, false, false, false]);
    expect(["", "x", 1, undefined].map(value => isSettingValue(EPieceValue.TEXT, value))).toEqual([true, true, false, false]);
  });

  it("should be kept within what it can be, and be whole where it counts something", () => {
    expect([-4, 7.4, 300].map(value => clampSetting(value, { min: 0, max: 100, isWhole: true }))).toEqual([0, 7, 100]);
    expect(clampSetting(7.4, { min: 0, max: 100, isWhole: false })).toBe(7.4);
  });
});

describe("what takes a setting", () => {
  it("should be listed with what it has, the TextDraws first", () => {
    const gold = { value: 0xF2C14EFF, named: { palette: "shop", color: "gold" } };

    expect(listTakers(CARD)).toEqual([
      { kind: EMemberKind.TEXTDRAW, id: "name", field: "text", setting: "name", value: "Pistol", named: undefined },
      { kind: EMemberKind.TEXTDRAW, id: "price", field: "color", setting: "accent", ...gold },
      { kind: EMemberKind.GROUP, id: "bar", field: "full", setting: "stock", value: 80, named: undefined },
      { kind: EMemberKind.GROUP, id: "bar", field: "color", setting: "accent", ...gold },
    ]);
  });

  it("should be a text, a color or a number, and not what names a picture or is one of a few", () => {
    const [name, , sprite] = CARD.textdraws;
    const [bar] = CARD.groups;

    expect(["text", "color", "boxColor", "backgroundColor", "shadow"].map(field => getSettingKind(name!, field))).toEqual(["text", "color", "color", "color", null]);
    expect(["text", "color"].map(field => getSettingKind(sprite!, field))).toEqual([null, "color"]);
    expect(["full", "color", "direction", "corner"].map(field => getSettingKind(bar!, field))).toEqual(["number", "color", null, null]);
    expect(getSettingKind({ id: "a", name: "a", group: null }, "color")).toBeNull();
  });

  it("should not be a text nobody reads, of a ring that says something else", () => {
    const ring = (kind: string): IPiece["values"] => createPieceValues(EPieceKind.RADIAL, { [EPieceSetting.TEXT_KIND]: kind });

    expect(["percent", "own", "none"].map(kind => isPieceSettingUsed(ring(kind), EPieceSetting.TEXT))).toEqual([false, true, false]);
    expect(["percent", "own", "none"].map(kind => isPieceSettingUsed(ring(kind), EPieceSetting.TEXT_COLOR))).toEqual([true, true, false]);
    expect(isPieceSettingUsed(createPieceValues(EPieceKind.BUTTON), EPieceSetting.TEXT)).toBe(true);
    expect(getSettingKind({ id: "a", name: "a", group: null, piece: { ...BAR, kind: EPieceKind.RADIAL, values: ring("percent") } }, "text")).toBeNull();
  });

  it("should say what a number is kept within, the narrowest of all that take it", () => {
    const both = { ...CARD, groups: [...CARD.groups, { id: "fade", name: "Fade", group: null, piece: { ...BAR, kind: EPieceKind.GRADIENT, settings: { [EPieceSetting.STEPS]: "stock" } } }] };
    const takers = listTakers(both).filter(({ setting }) => setting === "stock");

    expect(getSettingLimits(CARD, takers.slice(0, 1))).toEqual({ min: 0, max: 100, isWhole: false });
    expect(getSettingLimits(both, takers)).toEqual({ min: 2, max: 32, isWhole: true });
    expect(toTakenSettings(both, listTakers(both))[2]).toEqual({ ...STOCK, min: 2, max: 32 });
    expect(toTakenSettings(CARD, listTakers(CARD))).toBe(CARD.settings);
    expect(toTakenSettings(CARD, [])).toEqual([]);
  });

  it("should say so by itself, and be the very one it was where that is no other", () => {
    const [, price, sprite] = CARD.textdraws;

    expect(withTextDrawSetting(price!, "color", "accent")).toBe(price);
    expect(withTextDrawSetting(price!, "text", "name").settings).toEqual({ color: "accent", text: "name" });
    expect(withTextDrawSetting(price!, "color", undefined)).not.toHaveProperty("settings");
    expect(withTextDrawSetting(sprite!, "color", undefined)).toBe(sprite);
    expect(withPieceSetting(BAR, EPieceSetting.FULL, "stock")).toBe(BAR);
    expect(withPieceSetting(BAR, EPieceSetting.CORNER, "stock")).toBe(BAR);
    expect(withPieceSetting(withPieceSetting(BAR, EPieceSetting.FULL, undefined), EPieceSetting.COLOR, undefined)).not.toHaveProperty("settings");
  });

  it("should be let go of with the value it has", () => {
    const free = dropTakers(CARD, ({ setting }) => setting === "accent");

    expect(listTakers(free).map(({ setting }) => setting)).toEqual(["name", "stock"]);
    expect(find(free, "price")).toMatchObject({ color: 0xF2C14EFF, named: { color: { color: "gold" } } });
    expect(free.settings).toBe(CARD.settings);
    expect(dropTakers(CARD, () => false)).toBe(CARD);
  });
});

describe("the settings of a document", () => {
  it("should be written behind everything else, and read back as they were", () => {
    expect(parseDocument(serializeDocument(CARD))).toEqual([null, CARD]);
    expect(Object.keys(JSON.parse(serializeDocument(CARD)) as object).at(-1)).toBe("settings");
    expect(JSON.parse(serializeDocument(CARD))).toMatchObject({ settings: [{ id: "name", name: "Name", kind: "text", value: "Pistol" }, { id: "accent", value: 4072754943 }, { id: "stock", min: 0, max: 100 }], textdraws: [{ settings: { text: "name" } }, { settings: { color: "accent" } }, {}] });
  });

  it("should not be told of where there are none, so that such a document is written as it was before", () => {
    const plain = createDocument({ name: "Card", textdraws: [createTextDraw({ id: "a", name: "a" })], settings: [] });

    expect(serializeDocument(plain)).not.toContain("settings");
    expect(plain).not.toHaveProperty("settings");
    expect(dropLooseSettings(plain)).toBe(plain);
    expect(withSettings(plain, [])).toBe(plain);
    expect(withSettings(CARD, [])).not.toHaveProperty("settings");
  });

  it("should each be left out where it is none, and never keep the document from being read", () => {
    const wrong: ReadonlyArray<readonly [change: Parameters<typeof read>[0], left: ReadonlyArray<string>]> = [
      [written => Object.assign(written, { settings: "many" }), []],
      [written => Object.assign(written.settings, { 0: null }), ["accent", "stock"]],
      [written => Object.assign(written.settings[0]!, { kind: "choice" }), ["accent", "stock"]],
      [written => Object.assign(written.settings[0]!, { value: 4 }), ["accent", "stock"]],
      [written => Object.assign(written.settings[0]!, { name: null }), ["accent", "stock"]],
      [written => Object.assign(written.settings[0]!, { id: "stock" }), ["accent"]],
      [written => Object.assign(written.textdraws[0]!, { settings: ["name"] }), ["accent", "stock"]],
      [written => Object.assign(written.textdraws[0]!, { settings: { text: "accent" } }), ["accent", "stock"]],
      [written => Object.assign(written.textdraws[0]!, { settings: { text: 3, shadow: "stock" } }), ["accent", "stock"]],
      [written => Object.assign(written.groups[0]!.piece, { settings: { full: "gone", color: "accent", direction: "stock" } }), ["name", "accent"]],
    ];

    for (const [change, left] of wrong) {
      expect(read(change).settings?.map(({ id }) => id) ?? []).toEqual(left);
    }
  });

  it("should have nothing look other than it was saved: what has another value takes none", () => {
    const odd = read(written => Object.assign(written.textdraws[1]!, { color: 255 }));

    expect(find(odd, "price")).toMatchObject({ color: 255 });
    expect(find(odd, "price")).not.toHaveProperty("settings");
    expect(odd.settings).toHaveLength(3);
    expect(read(written => Object.assign(written.settings[1]!, { value: 1 })).settings?.map(({ id }) => id)).toEqual(["name", "stock"]);
  });

  it("should say what a number is kept within whatever was written of it", () => {
    expect(read(written => Object.assign(written.settings[2]!, { min: 50, max: "x" })).settings?.[2]).toEqual(STOCK);
  });

  it("should be found by their ids", () => {
    expect(findSetting(CARD, "accent")).toBe(ACCENT);
    expect(findSetting(CARD, undefined)).toBeUndefined();
    expect(findSetting(createDocument({ name: "x" }), "accent")).toBeUndefined();
  });

  it("should change with the palette they follow, together with all that takes them", () => {
    const red = settleColors(CARD, { ...CARD, palettes: [{ ...SHOP, colors: [{ ...SHOP.colors[0]!, color: 0xFF0000FF }] }] });
    const gone = settleColors(CARD, { ...CARD, palettes: [] });

    expect(red.settings?.[1]).toEqual({ ...ACCENT, value: 0xFF0000FF });
    expect(listTakers(red).filter(({ setting }) => setting === "accent").map(({ value }) => value)).toEqual([0xFF0000FF, 0xFF0000FF]);
    expect(gone.settings?.[1]).not.toHaveProperty("named");
    expect(gone.settings?.[1]?.value).toBe(0xF2C14EFF);
    expect(settleColors(CARD, { ...CARD, settings: [NAME, { ...ACCENT, value: 5 }, STOCK] }).settings?.[1]).toEqual({ id: "accent", name: "Accent", kind: "color", value: 5 });
  });
});

describe("what a copy was given for the settings of its prefab", () => {
  const copy: ICopy = { prefab: "p", name: "Card", version: 1, place: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, without: [], isArranged: false };

  it("should be what it says, and nothing where it has it from the prefab", () => {
    const given = withGiven(withGiven(copy, "accent", { value: 0xF2C14EFF, named: ACCENT.named }), "stock", { value: 10, named: undefined });

    expect(given).toEqual({ ...copy, values: { accent: 0xF2C14EFF, stock: 10 }, named: { accent: ACCENT.named } });
    expect(getGiven(given, "accent")).toEqual({ value: 0xF2C14EFF, named: ACCENT.named });
    expect(getGiven(given, "name")).toBeNull();
    expect(withGiven(given, "stock", { value: 10, named: undefined })).toBe(given);
    expect(withGiven(copy, "stock", null)).toBe(copy);
    expect(withGiven(withGiven(given, "stock", null), "accent", null)).toEqual(copy);
  });

  it("should be told from what every object has", () => {
    expect(getGiven({ values: {} }, "constructor")).toBeNull();
    expect(getGiven(withGiven(copy, "__proto__", { value: 3, named: undefined }), "__proto__")?.value).toBe(3);
  });

  it("should be written and read with the copy, without what is no value, and follow a palette as any color does", () => {
    const document = createDocument({ name: "Shop", palettes: [SHOP], groups: [{ id: "a", name: "a", group: null, copy: withGiven(withGiven(copy, "accent", { value: 0xF2C14EFF, named: ACCENT.named }), "name", { value: "Rifle", named: undefined }) }], textdraws: [createTextDraw({ id: "x", name: "x", group: "a", part: "price" })] });
    const readAs = (values: unknown): ICopy | undefined => {
      const written = JSON.parse(serializeDocument(document)) as IWritten;

      Object.assign(written.groups[0]!.copy, { values });

      return parseDocument(JSON.stringify(written))[1]?.groups[0]?.copy;
    };

    expect(parseDocument(serializeDocument(document))).toEqual([null, document]);
    expect(readAs({ accent: 5, name: null, stock: 3 })).toEqual({ ...copy, values: { accent: 5, stock: 3 } });
    expect(readAs([])).toEqual(copy);

    const red = settleColors(document, { ...document, palettes: [{ ...SHOP, colors: [{ ...SHOP.colors[0]!, color: 0xFF0000FF }] }] });

    expect(getGiven(red.groups[0]!.copy!, "accent")).toEqual({ value: 0xFF0000FF, named: ACCENT.named });
  });
});
