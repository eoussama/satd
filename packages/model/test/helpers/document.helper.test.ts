import type { IDocument } from "../../src/types/document.type.ts";

import { describe, expect, it } from "vitest";

import { MAX_GROUP_DEPTH } from "../../src/consts/group.const.ts";
import { MAX_PALETTE_COLORS, MAX_PALETTES } from "../../src/consts/limit.const.ts";
import { EAlignment } from "../../src/enums/alignment.enum.ts";
import { EFont } from "../../src/enums/font.enum.ts";
import { EScope } from "../../src/enums/scope.enum.ts";
import { DocumentError } from "../../src/errors/document.error.ts";
import { createDocument, parseDocument, readDocument, readNamedColor, readPalette, serializeDocument, toWrittenDocument } from "../../src/helpers/document.helper.ts";
import { createTextDraw } from "../../src/helpers/textdraw.helper.ts";
import { follow, paint, SHOP, toPalette } from "../fixtures/palette.fixture.ts";
import { toButton, toButtonDocument } from "../fixtures/piece.fixture.ts";



/**
 * @description
 * A document whose TextDraws differ from the defaults in every field between them
 */
const DOCUMENT: IDocument = createDocument({
  name: "Speedometer",
  textdraws: [
    createTextDraw({ id: "a", name: "gTitle" }),
    createTextDraw({
      id: "b",
      name: "gSpeed",
      scope: EScope.PLAYER,
      text: "~r~100 ~w~km/h",
      position: { x: -12.5, y: 700.125 },
      letterSize: { x: 0.238997, y: -1 },
      textSize: { x: 320, y: 0 },
      alignment: EAlignment.CENTER,
      color: 0xFFFFFFFF,
      useBox: true,
      boxColor: 0x00000066,
      shadow: -1,
      outline: 300,
      backgroundColor: 0x80000000,
      font: EFont.PRICEDOWN,
      proportional: false,
      selectable: true,
    }),
    createTextDraw({ id: "c", name: "gIcon", font: EFont.SPRITE, text: "hud:radar_impound", textSize: { x: 16, y: -16 } }),
    createTextDraw({
      id: "d",
      name: "gCar",
      font: EFont.PREVIEW,
      preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 0.5, vehicleColors: [3, 6] },
    }),
  ],
});

/**
 * @description
 * Find what holds a value in the test document as JSON reads it, to change it as untrusted text would
 *
 * @param document - The document, as JSON reads it
 * @param path - Where the value is, with a dot between each key or index
 * @returns What holds the value, and the key it holds it under
 */
function locate(document: unknown, path: string): [Record<string, unknown>, string] {
  const keys = path.split(".");
  const last = keys.pop()!;
  const holder = keys.reduce((value, key) => (value as Record<string, unknown>)[key], document);

  return [holder as Record<string, unknown>, last];
}

/**
 * @description
 * Write the test document with some of its values replaced
 *
 * @param changes - The new values, each under the path of the value it replaces
 * @returns The JSON text of the changed document
 */
function writeWith(changes: Record<string, unknown>): string {
  const document: unknown = JSON.parse(serializeDocument(DOCUMENT));

  for (const [path, value] of Object.entries(changes)) {
    const [holder, key] = locate(document, path);

    holder[key] = value;
  }

  return JSON.stringify(document);
}

/**
 * @description
 * Write the test document with one of its values taken out
 *
 * @param path - Where the value to take out is
 * @returns The JSON text of the changed document
 */
function writeWithout(path: string): string {
  const document: unknown = JSON.parse(serializeDocument(DOCUMENT));
  const [holder, key] = locate(document, path);

  delete holder[key];

  return JSON.stringify(document);
}

describe("createDocument", () => {
  it("should create an empty document in the current version of the format", () => {
    expect(createDocument({ name: "Speedometer" })).toEqual({ version: 1, name: "Speedometer", textdraws: [], groups: [], palettes: [] });
  });

  it("should keep its TextDraws in the order they are given", () => {
    const first = createTextDraw({ id: "a", name: "gFirst" });
    const second = createTextDraw({ id: "b", name: "gSecond", scope: EScope.PLAYER });
    const document = createDocument({ name: "Speedometer", textdraws: [first, second] });

    expect(document.textdraws).toEqual([first, second]);
  });

  it("should keep its own list of TextDraws", () => {
    const textdraws = [createTextDraw({ id: "a", name: "gFirst" })];
    const document = createDocument({ name: "Speedometer", textdraws });

    textdraws.push(createTextDraw({ id: "b", name: "gSecond" }));

    expect(document.textdraws).toHaveLength(1);
  });
});

describe("serializeDocument", () => {
  it("should write JSON that holds the whole document, each float as the decimal that stands for it", () => {
    const textdraw = createTextDraw({ id: "a", name: "gTitle", position: { x: 317.8, y: 0.1 }, textSize: { x: 100.1, y: 33.3 }, preview: { rotation: { x: 0.1, y: -22.3, z: 359.9 }, zoom: 0.7 } });

    expect(JSON.parse(serializeDocument(createDocument({ name: "One", textdraws: [textdraw] })))).toEqual({
      version: 1,
      name: "One",
      textdraws: [{
        id: "a",
        name: "gTitle",
        scope: 0,
        text: "_",
        position: { x: 317.8, y: 0.1 },
        letterSize: { x: 0.48, y: 1.12 },
        textSize: { x: 100.1, y: 33.3 },
        alignment: 1,
        color: 0xE1E1E1FF,
        useBox: false,
        boxColor: 0x80808080,
        shadow: 2,
        outline: 0,
        backgroundColor: 0x000000FF,
        font: 1,
        proportional: true,
        selectable: false,
        preview: { model: 0, rotation: { x: 0.1, y: -22.3, z: 359.9 }, zoom: 0.7, vehicleColors: [-1, -1] },
      }],
    });
  });

  it("should write a letter size of 0.48 as 0.48, not as the digits a double holds of the float32", () => {
    const text = serializeDocument(createDocument({ name: "One", textdraws: [createTextDraw({ id: "a", name: "gTitle" })] }));

    expect(text).toContain("\"letterSize\": {\n        \"x\": 0.48,\n        \"y\": 1.12\n      }");
    expect(text).not.toContain("0.4799999");
  });

  it("should write the fields of a TextDraw in the order the record declares them", () => {
    const [textdraw] = DOCUMENT.textdraws;
    const saved = JSON.parse(serializeDocument(DOCUMENT)) as { textdraws: Array<{ preview: object }> };

    // One that is in no group does not say so.
    expect(Object.keys(saved.textdraws[0] ?? {})).toEqual(Object.keys(textdraw ?? {}).filter(key => key !== "group"));
    expect(Object.keys(saved.textdraws[0]?.preview ?? {})).toEqual(Object.keys(textdraw?.preview ?? {}));
  });

  it("should write the whole numbers as they are, also those no float32 holds", () => {
    const textdraw = { ...createTextDraw({ id: "a", name: "gWhole" }), color: 0xE1E1E1FF, shadow: 16777217, outline: 0.1, preview: { ...DOCUMENT.textdraws[0]!.preview, model: 16777217, vehicleColors: [0.1, 16777217] as const } };
    const saved = JSON.parse(serializeDocument(createDocument({ name: "Whole", textdraws: [textdraw] }))) as { textdraws: Array<object> };

    expect(saved.textdraws[0]).toMatchObject({ color: 0xE1E1E1FF, shadow: 16777217, outline: 0.1, preview: { model: 16777217, vehicleColors: [0.1, 16777217] } });
  });

  it("should write a float that is not a float32 as the decimal of the float32 nearest to it", () => {
    const textdraw = { ...createTextDraw({ id: "a", name: "gDouble" }), position: { x: 0.123456789012, y: 16777217 } };
    const saved = JSON.parse(serializeDocument(createDocument({ name: "Double", textdraws: [textdraw] }))) as { textdraws: Array<object> };

    expect(saved.textdraws[0]).toMatchObject({ position: { x: 0.12345679, y: 16777216 } });
  });

  it("should write a float that is not finite as nothing, as JSON does", () => {
    const textdraw = createTextDraw({ id: "a", name: "gBroken", position: { x: Number.NaN, y: Number.NEGATIVE_INFINITY } });
    const saved = JSON.parse(serializeDocument(createDocument({ name: "Broken", textdraws: [textdraw] }))) as { textdraws: Array<object> };

    expect(saved.textdraws[0]).toMatchObject({ position: { x: null, y: null } });
  });

  it("should leave the document it writes as it is", () => {
    const before = JSON.stringify(DOCUMENT);

    serializeDocument(DOCUMENT);

    expect(JSON.stringify(DOCUMENT)).toBe(before);
    expect(DOCUMENT.textdraws[0]?.letterSize.x).toBe(Math.fround(0.48));
  });

  it("should indent by two spaces, with the version first", () => {
    expect(serializeDocument(createDocument({ name: "Empty" }))).toBe("{\n  \"version\": 1,\n  \"name\": \"Empty\",\n  \"textdraws\": []\n}");
  });
});

describe("parseDocument", () => {
  it("should read back the document that was written", () => {
    expect(parseDocument(serializeDocument(DOCUMENT))).toEqual([null, DOCUMENT]);
  });

  it("should read back every float of a document as the float32 it was written from", () => {
    const view = new DataView(new ArrayBuffer(4));
    const textdraws = Array.from({ length: 200 }, (_, index) => {
      const floats = Array.from({ length: 10 }, (__, place) => {
        view.setUint32(0, Math.imul(index * 10 + place + 1, 2654435761) & 0x7F7FFFFF);

        return view.getFloat32(0) * (place % 2 === 0 ? 1 : -1);
      });
      const [x = 0, y = 0, width = 0, height = 0, wrap = 0, center = 0, pitch = 0, roll = 0, yaw = 0, zoom = 0] = floats;

      return createTextDraw({ id: `t${index}`, name: `gFloat${index}`, position: { x, y }, letterSize: { x: width, y: height }, textSize: { x: wrap, y: center }, preview: { rotation: { x: pitch, y: roll, z: yaw }, zoom } });
    });
    const document = createDocument({ name: "Floats", textdraws });

    expect(parseDocument(serializeDocument(document))).toEqual([null, document]);
  });

  it("should read a document that writes back as the same text", () => {
    const text = serializeDocument(DOCUMENT);
    const [, document] = parseDocument(text);

    expect(document).not.toBeNull();
    expect(serializeDocument(document!)).toBe(text);
  });

  it("should read an empty document", () => {
    expect(parseDocument("{\"version\":1,\"name\":\"\",\"textdraws\":[]}")).toEqual([null, { version: 1, name: "", textdraws: [], groups: [], palettes: [] }]);
  });

  it("should keep the white whose red would turn a signed number negative", () => {
    const [, document] = parseDocument(serializeDocument(DOCUMENT));

    expect(document?.textdraws[1]?.color).toBe(4294967295);
  });

  it("should keep a color of zero, the black that does not show", () => {
    const [error, document] = parseDocument(writeWith({ "textdraws.0.color": 0, "textdraws.0.boxColor": 0, "textdraws.0.backgroundColor": 0 }));

    expect(error).toBeNull();
    expect(document?.textdraws[0]).toMatchObject({ color: 0, boxColor: 0, backgroundColor: 0 });
  });

  it("should leave out whatever the record does not hold", () => {
    const text = writeWith({
      "zoom": 2,
      "textdraws.0.locked": true,
      "textdraws.0.position.z": 5,
      "textdraws.0.preview.rotation.w": 1,
    });

    expect(parseDocument(text)).toEqual([null, DOCUMENT]);
  });

  it("should leave what the game would make of a value to validation", () => {
    const text = writeWith({
      "textdraws.0.shadow": 1.5,
      "textdraws.0.outline": 999,
      "textdraws.0.preview.model": -70000,
      "textdraws.0.text": "",
    });
    const [error, document] = parseDocument(text);

    expect(error).toBeNull();
    expect(document?.textdraws[0]).toMatchObject({ shadow: 1.5, outline: 999, text: "", preview: { model: -70000 } });
  });

  it("should bring a position, a size, a rotation and a zoom to the float32 nearest to what is written", () => {
    const [error, document] = parseDocument(writeWith({
      "textdraws.0.position.x": 317.8,
      "textdraws.0.position.y": 0.1,
      "textdraws.0.letterSize.x": 0.3,
      "textdraws.0.letterSize.y": 1.2,
      "textdraws.0.textSize.x": 100.1,
      "textdraws.0.textSize.y": 33.3,
      "textdraws.0.preview.rotation.x": 0.1,
      "textdraws.0.preview.rotation.y": -22.3,
      "textdraws.0.preview.rotation.z": 359.9,
      "textdraws.0.preview.zoom": 0.7,
    }));

    expect(error).toBeNull();
    expect(document?.textdraws[0]).toMatchObject({
      position: { x: Math.fround(317.8), y: Math.fround(0.1) },
      letterSize: { x: Math.fround(0.3), y: Math.fround(1.2) },
      textSize: { x: Math.fround(100.1), y: Math.fround(33.3) },
      preview: { rotation: { x: Math.fround(0.1), y: Math.fround(-22.3), z: Math.fround(359.9) }, zoom: Math.fround(0.7) },
    });
    expect(document?.textdraws[0]?.position.x).not.toBe(317.8);
  });

  it("should read a letter size written as 0.48 and 1.12 as the one a TextDraw is created with", () => {
    const [, document] = parseDocument(writeWith({ "textdraws.0.letterSize.x": 0.48, "textdraws.0.letterSize.y": 1.12 }));

    expect(document).toEqual(DOCUMENT);
  });

  it("should read every float of a document it reads as a float32", () => {
    const [, document] = parseDocument(writeWith({ "textdraws.1.position.x": 0.123456789, "textdraws.3.preview.zoom": 1.000000001 }));
    const floats = document?.textdraws.flatMap(({ letterSize, position, preview, textSize }) => [position.x, position.y, letterSize.x, letterSize.y, textSize.x, textSize.y, preview.rotation.x, preview.rotation.y, preview.rotation.z, preview.zoom]);

    expect(floats).toHaveLength(40);
    expect(floats?.filter(value => Math.fround(value) !== value)).toEqual([]);
  });

  it("should read a zero written with a sign as the zero that has none", () => {
    const text = serializeDocument(DOCUMENT).replace("700.125", "-0").replace("-12.5", "-0.0");
    const [error, document] = parseDocument(text);

    expect(error).toBeNull();
    expect(Object.is(document?.textdraws[1]?.position.x, 0)).toBe(true);
    expect(Object.is(document?.textdraws[1]?.position.y, 0)).toBe(true);
  });

  it("should read a whole number and a color written as a zero with a sign as the zero that has none", () => {
    const text = serializeDocument(DOCUMENT)
      .replace("\"color\": 4294967295", "\"color\": -0")
      .replace("\"boxColor\": 102", "\"boxColor\": -0.0")
      .replace("\"shadow\": -1", "\"shadow\": -0")
      .replace("\"outline\": 300", "\"outline\": -0e0")
      .replace("\"backgroundColor\": 2147483648", "\"backgroundColor\": -0")
      .replace("\"model\": 411", "\"model\": -0")
      .replace(/3,\s+6/, "-0, -0");
    const [error, document] = parseDocument(text);
    const speed = document?.textdraws[1];
    const car = document?.textdraws[3];
    const wholes = [speed?.color, speed?.boxColor, speed?.shadow, speed?.outline, speed?.backgroundColor, car?.preview.model, ...(car?.preview.vehicleColors ?? [])];

    expect(text.split("-0")).toHaveLength(9);
    expect(error).toBeNull();
    expect(wholes).toHaveLength(8);
    expect(wholes.filter(value => !Object.is(value, 0))).toEqual([]);
  });

  it("should read a document whose every zero is written with a sign as one that writes back as it reads", () => {
    const signed = serializeDocument(DOCUMENT).replace(/(?<![\d.-])0(?![\d.])/g, "-0");
    const [error, document] = parseDocument(signed);
    const [, again] = parseDocument(serializeDocument(document ?? DOCUMENT));

    expect(signed).not.toBe(serializeDocument(DOCUMENT));
    expect(error).toBeNull();
    expect(document).toEqual(DOCUMENT);
    expect(again).toEqual(document);
    expect(serializeDocument(document ?? createDocument({ name: "" }))).toBe(serializeDocument(DOCUMENT));
  });

  it("should take the largest number a float32 holds, and refuse a number too large for one", () => {
    const largest = 3.4028234663852886e38;
    const [error, document] = parseDocument(writeWith({ "textdraws.0.position.x": largest, "textdraws.0.position.y": -largest }));
    const [tooLarge] = parseDocument(writeWith({
      "textdraws.0.position.x": 1e39,
      "textdraws.0.letterSize.y": -1e39,
      "textdraws.0.textSize.x": 3.5e38,
      "textdraws.0.preview.rotation.z": 1e300,
      "textdraws.0.preview.zoom": 1e39,
    }));

    expect(error).toBeNull();
    expect(document?.textdraws[0]?.position).toEqual({ x: largest, y: -largest });
    expect(tooLarge?.problems).toEqual([
      { path: "textdraws[0].position.x", message: "expected a number a 32-bit float can hold" },
      { path: "textdraws[0].letterSize.y", message: "expected a number a 32-bit float can hold" },
      { path: "textdraws[0].textSize.x", message: "expected a number a 32-bit float can hold" },
      { path: "textdraws[0].preview.rotation.z", message: "expected a number a 32-bit float can hold" },
      { path: "textdraws[0].preview.zoom", message: "expected a number a 32-bit float can hold" },
    ]);
  });

  it("should tell a float that is not a number once, as not a number", () => {
    const [error] = parseDocument(writeWith({ "textdraws.0.position.x": "left", "textdraws.0.preview.zoom": null }));

    expect(error?.problems).toEqual([
      { path: "textdraws[0].position.x", message: "expected a finite number" },
      { path: "textdraws[0].preview.zoom", message: "expected a finite number" },
    ]);
  });

  it("should read the whole numbers as they are written, also those no float32 holds", () => {
    const [error, document] = parseDocument(writeWith({
      "textdraws.0.color": 0xE1E1E1FF,
      "textdraws.0.shadow": 16777217,
      "textdraws.0.outline": 0.1,
      "textdraws.0.preview.model": 1e39,
      "textdraws.0.preview.vehicleColors": [0.1, 16777217],
    }));

    expect(error).toBeNull();
    expect(document?.textdraws[0]).toMatchObject({ color: 0xE1E1E1FF, shadow: 16777217, outline: 0.1, preview: { model: 1e39, vehicleColors: [0.1, 16777217] } });
  });

  it("should return an error for text that is not JSON", () => {
    for (const text of ["", "{", "not json", "{\"version\":1,}", "undefined"]) {
      const [error, document] = parseDocument(text);

      expect(error).toBeInstanceOf(DocumentError);
      expect(error?.problems).toEqual([{ path: "", message: "expected JSON" }]);
      expect(document).toBeNull();
    }
  });

  it("should return an error for JSON that is not an object", () => {
    for (const text of ["null", "[]", "42", "\"document\"", "true"]) {
      const [error, document] = parseDocument(text);

      expect(error?.problems).toEqual([{ path: "", message: "expected an object" }]);
      expect(document).toBeNull();
    }
  });

  it("should not read a document in another version of the format any further", () => {
    for (const version of [0, 2, "1", null, undefined]) {
      const [error, document] = parseDocument(JSON.stringify({ version, name: 5, textdraws: "none" }));

      expect(error?.problems).toEqual([{ path: "version", message: "expected 1" }]);
      expect(document).toBeNull();
    }
  });

  it("should tell when the name or the list of TextDraws is not what it should be", () => {
    const [error] = parseDocument("{\"version\":1,\"name\":5,\"textdraws\":{}}");

    expect(error?.problems).toEqual([
      { path: "name", message: "expected a string" },
      { path: "textdraws", message: "expected a list" },
    ]);
  });

  it("should tell when the name or the list of TextDraws is missing", () => {
    const [error] = parseDocument("{\"version\":1}");

    expect(error?.problems).toEqual([
      { path: "name", message: "expected a string" },
      { path: "textdraws", message: "expected a list" },
    ]);
  });

  it("should tell which TextDraw is not an object", () => {
    for (const textdraw of [null, "gTitle", 7, []]) {
      const [error] = parseDocument(JSON.stringify({ version: 1, name: "", textdraws: [DOCUMENT.textdraws[0], textdraw] }));

      expect(error?.problems).toEqual([{ path: "textdraws[1]", message: "expected an object" }]);
    }
  });

  it("should tell every TextDraw that has the id of one before it", () => {
    const [error, document] = parseDocument(writeWith({ "textdraws.2.id": "a", "textdraws.3.id": "a" }));

    expect(error?.problems).toEqual([
      { path: "textdraws[2].id", message: "expected an id that no TextDraw before it has" },
      { path: "textdraws[3].id", message: "expected an id that no TextDraw before it has" },
    ]);
    expect(document).toBeNull();
  });

  it("should tell ids apart by their case, and take an empty one once", () => {
    expect(parseDocument(writeWith({ "textdraws.0.id": "", "textdraws.2.id": "B" }))[0]).toBeNull();
  });

  it("should not take TextDraws that have no id to read for ones that share an id", () => {
    const [error] = parseDocument(JSON.stringify({ version: 1, name: "", textdraws: [null, null, { ...DOCUMENT.textdraws[0], id: 1 }, { ...DOCUMENT.textdraws[0], id: 1 }] }));

    expect(error?.problems).toEqual([
      { path: "textdraws[0]", message: "expected an object" },
      { path: "textdraws[1]", message: "expected an object" },
      { path: "textdraws[2].id", message: "expected a string" },
      { path: "textdraws[3].id", message: "expected a string" },
    ]);
  });

  it.each([
    ["id", 5, "expected a string"],
    ["name", null, "expected a string"],
    ["scope", 2, "expected one of 0, 1"],
    ["scope", "global", "expected one of 0, 1"],
    ["text", 1, "expected a string"],
    ["position", "0,0", "expected an object"],
    ["position", [0, 0], "expected an object"],
    ["letterSize", null, "expected an object"],
    ["textSize", 1280, "expected an object"],
    ["alignment", 0, "expected one of 1, 2, 3"],
    ["alignment", 4, "expected one of 1, 2, 3"],
    ["color", -1, "expected a color, a whole number from 0 to 4294967295"],
    ["color", 4294967296, "expected a color, a whole number from 0 to 4294967295"],
    ["color", 1.5, "expected a color, a whole number from 0 to 4294967295"],
    ["color", "0xFF0000FF", "expected a color, a whole number from 0 to 4294967295"],
    ["useBox", 1, "expected true or false"],
    ["boxColor", null, "expected a color, a whole number from 0 to 4294967295"],
    ["shadow", "2", "expected a finite number"],
    ["outline", null, "expected a finite number"],
    ["backgroundColor", true, "expected a color, a whole number from 0 to 4294967295"],
    ["font", 6, "expected one of 0, 1, 2, 3, 4, 5"],
    ["font", -1, "expected one of 0, 1, 2, 3, 4, 5"],
    ["font", 1.5, "expected one of 0, 1, 2, 3, 4, 5"],
    ["proportional", "true", "expected true or false"],
    ["selectable", 0, "expected true or false"],
    ["preview", null, "expected an object"],
    ["preview", [], "expected an object"],
  ])("should tell when the %s of a TextDraw is %j", (field, value, message) => {
    const [error, document] = parseDocument(writeWith({ [`textdraws.1.${field}`]: value }));

    expect(error?.problems).toEqual([{ path: `textdraws[1].${field}`, message }]);
    expect(document).toBeNull();
  });

  it.each([
    "id",
    "name",
    "scope",
    "text",
    "position",
    "letterSize",
    "textSize",
    "alignment",
    "color",
    "useBox",
    "boxColor",
    "shadow",
    "outline",
    "backgroundColor",
    "font",
    "proportional",
    "selectable",
    "preview",
  ])("should tell when the %s of a TextDraw is missing", (field) => {
    const [error] = parseDocument(writeWithout(`textdraws.0.${field}`));

    expect(error?.problems).toHaveLength(1);
    expect(error?.problems[0].path).toBe(`textdraws[0].${field}`);
  });

  it.each([
    ["position", "x"],
    ["position", "y"],
    ["letterSize", "x"],
    ["letterSize", "y"],
    ["textSize", "x"],
    ["textSize", "y"],
  ])("should tell when the %s of a TextDraw has a %s that is not a number", (field, axis) => {
    const [error] = parseDocument(writeWith({ [`textdraws.2.${field}.${axis}`]: "1" }));

    expect(error?.problems).toEqual([{ path: `textdraws[2].${field}.${axis}`, message: "expected a finite number" }]);
  });

  it.each([
    ["model", "411", "preview.model", "expected a finite number"],
    ["zoom", null, "preview.zoom", "expected a finite number"],
    ["rotation", [0, 0, 0], "preview.rotation", "expected an object"],
    ["rotation", { x: 0, y: 0 }, "preview.rotation.z", "expected a finite number"],
    ["rotation", { x: "0", y: 0, z: 0 }, "preview.rotation.x", "expected a finite number"],
    ["rotation", { x: 0, y: null, z: 0 }, "preview.rotation.y", "expected a finite number"],
    ["vehicleColors", "3,6", "preview.vehicleColors", "expected a list of two numbers"],
    ["vehicleColors", [3], "preview.vehicleColors", "expected a list of two numbers"],
    ["vehicleColors", [3, 6, 9], "preview.vehicleColors", "expected a list of two numbers"],
    ["vehicleColors", ["3", 6], "preview.vehicleColors[0]", "expected a finite number"],
    ["vehicleColors", [3, null], "preview.vehicleColors[1]", "expected a finite number"],
  ])("should tell when the %s of a model preview is %j", (field, value, path, message) => {
    const [error] = parseDocument(writeWith({ [`textdraws.3.preview.${field}`]: value }));

    expect(error?.problems).toEqual([{ path: `textdraws[3].${path}`, message }]);
  });

  it("should tell when a number is written too large for JSON to keep finite", () => {
    const text = serializeDocument(DOCUMENT).replace("700.125", "1e999");
    const [error] = parseDocument(text);

    expect(error?.problems).toEqual([{ path: "textdraws[1].position.y", message: "expected a finite number" }]);
  });

  it("should not read back a number that was not finite when it was written", () => {
    const broken = createTextDraw({ id: "a", name: "gBroken", position: { x: Number.NaN, y: Number.POSITIVE_INFINITY } });
    const [error] = parseDocument(serializeDocument(createDocument({ name: "Broken", textdraws: [broken] })));

    expect(error?.problems).toEqual([
      { path: "textdraws[0].position.x", message: "expected a finite number" },
      { path: "textdraws[0].position.y", message: "expected a finite number" },
    ]);
  });

  it("should list everything wrong, in every TextDraw", () => {
    const [error, document] = parseDocument(writeWith({
      "name": null,
      "textdraws.0.id": 1,
      "textdraws.0.position.x": "left",
      "textdraws.2": "gIcon",
      "textdraws.3.font": 9,
      "textdraws.3.preview.zoom": "far",
    }));

    expect(error?.problems).toEqual([
      { path: "name", message: "expected a string" },
      { path: "textdraws[0].id", message: "expected a string" },
      { path: "textdraws[0].position.x", message: "expected a finite number" },
      { path: "textdraws[2]", message: "expected an object" },
      { path: "textdraws[3].font", message: "expected one of 0, 1, 2, 3, 4, 5" },
      { path: "textdraws[3].preview.zoom", message: "expected a finite number" },
    ]);
    expect(error?.message).toBe("The document cannot be read. name: expected a string, and 5 more");
    expect(document).toBeNull();
  });

  it("should never throw, whatever it is given", () => {
    const texts = ["", "\u0000", "[".repeat(100000), "{\"__proto__\":{\"version\":1}}", "{\"version\":1,\"name\":\"a\",\"textdraws\":[{\"__proto__\":null}]}"];

    for (const text of texts) {
      expect(() => parseDocument(text)).not.toThrow();
      expect(parseDocument(text)[0]).toBeInstanceOf(DocumentError);
    }
  });
});

describe("the groups of a document", () => {
  /**
   * @description
   * A document with a group in a group, and one in both scopes
   */
  const GROUPED = createDocument({
    name: "Shop",
    textdraws: [
      createTextDraw({ id: "back", name: "back", group: "card" }),
      createTextDraw({ id: "buy", name: "buy", group: "button" }),
      createTextDraw({ id: "price", name: "price", group: "card", scope: EScope.PLAYER }),
      createTextDraw({ id: "title", name: "title" }),
    ],
    groups: [{ id: "card", name: "Card", group: null }, { id: "button", name: "", group: "card" }],
  });

  /**
   * @description
   * Read the grouped document with some of its values replaced
   *
   * @param change - Changes the document as JSON reads it
   * @returns What is wrong with it then, each with where it is
   */
  const findProblems = (change: (saved: { groups: Array<Record<string, unknown>>; textdraws: Array<Record<string, unknown>> }) => void): ReadonlyArray<string> => {
    const saved = JSON.parse(serializeDocument(GROUPED)) as Parameters<typeof change>[0];

    change(saved);

    return readDocument(saved)[0]?.problems.map(({ message, path }) => `${path}: ${message}`) ?? [];
  };

  it("should be read back as they were written", () => {
    expect(parseDocument(serializeDocument(GROUPED))).toEqual([null, GROUPED]);
  });

  it("should be written after the TextDraws, and which group something is in only where it is in one", () => {
    const saved = JSON.parse(serializeDocument(GROUPED)) as { groups: unknown; textdraws: ReadonlyArray<object> };

    expect(Object.keys(saved)).toEqual(["version", "name", "textdraws", "groups"]);
    expect(saved.groups).toEqual([{ id: "card", name: "Card" }, { id: "button", name: "", group: "card" }]);
    expect(saved.textdraws.map(textdraw => "group" in textdraw)).toEqual([true, true, true, false]);
  });

  it("should not be written where there are none, so that such a document is the text it always was", () => {
    expect(serializeDocument(DOCUMENT)).not.toContain("group");
  });

  it("should be written the same way by whoever writes the document as a part of something larger", () => {
    expect(Object.keys(toWrittenDocument(DOCUMENT))).toEqual(["version", "name", "textdraws"]);
    expect(JSON.parse(JSON.stringify(toWrittenDocument(GROUPED)))).toMatchObject({ groups: [{ id: "card" }, { group: "card" }] });
    expect(readDocument(JSON.parse(JSON.stringify(toWrittenDocument(GROUPED))))).toEqual([null, GROUPED]);
  });

  it("should be left out by whoever does not know them, with everything else in place", () => {
    const { groups, ...rest } = JSON.parse(serializeDocument(GROUPED)) as { groups: unknown; textdraws: ReadonlyArray<Record<string, unknown>> };
    const older = { ...rest, textdraws: rest.textdraws.map(({ group, ...textdraw }) => textdraw) };

    expect(groups).toHaveLength(2);
    expect(readDocument(older)).toEqual([null, { ...GROUPED, groups: [], textdraws: GROUPED.textdraws.map(textdraw => ({ ...textdraw, group: null })) }]);
  });

  it("should each be one of the document that is listed before what is in it", () => {
    const expected = "expected the id of a group of the document, listed before what is in it";

    expect(findProblems(({ groups }) => groups.reverse())).toEqual([`groups[0].group: ${expected}`]);
    expect(findProblems(({ groups }) => Object.assign(groups[0] ?? {}, { group: "card" }))).toEqual([`groups[0].group: ${expected}`]);
    expect(findProblems(({ textdraws }) => Object.assign(textdraws[3] ?? {}, { group: "gone" }))).toEqual([`textdraws[3].group: ${expected}`]);
    expect(findProblems(({ textdraws }) => Object.assign(textdraws[3] ?? {}, { group: 4 }))).toEqual([`textdraws[3].group: ${expected}`]);
  });

  it("should each have an id of its own and a name", () => {
    expect(findProblems(({ groups }) => Object.assign(groups[1] ?? {}, { id: "card" }))).toEqual(["groups[1].id: expected an id that no group before it has", "textdraws[1].group: expected the id of a group of the document, listed before what is in it"]);
    expect(findProblems(({ groups }) => Object.assign(groups[1] ?? {}, { name: null }))).toEqual(["groups[1].name: expected a string"]);
    expect(findProblems(({ groups }) => groups.push({}))).toEqual(["groups[2].id: expected a string", "groups[2].name: expected a string"]);
    expect(findProblems(({ groups }) => groups.push(null as never))).toEqual(["groups[2]: expected an object"]);
    expect(findProblems(saved => Object.assign(saved, { groups: {} }))[0]).toBe("groups: expected a list");
  });

  it("should not stand deeper in one another than they can", () => {
    const groups = Array.from({ length: MAX_GROUP_DEPTH + 1 }, (_, index) => ({ id: `${index}`, name: "", ...index > 0 && { group: `${index - 1}` } }));

    expect(readDocument({ version: 1, name: "", textdraws: [], groups: groups.slice(0, -1) })[0]).toBeNull();
    expect(readDocument({ version: 1, name: "", textdraws: [], groups })[0]?.problems).toEqual([{ path: `groups[${MAX_GROUP_DEPTH}].group`, message: `expected a group that is less than ${MAX_GROUP_DEPTH} deep` }]);
  });

  it("should be brought to their rules as they are read: none is empty, and what is in one stands together", () => {
    const [, document] = readDocument({
      ...GROUPED,
      textdraws: [...GROUPED.textdraws, createTextDraw({ id: "late", name: "late", group: "button" })],
      groups: [...GROUPED.groups, { id: "empty", name: "Empty", group: null }],
    });

    expect(document?.groups).toEqual(GROUPED.groups);
    expect(document?.textdraws.map(textdraw => textdraw.id)).toEqual(["title", "back", "price", "buy", "late"]);
  });
});

describe("readDocument", () => {
  it("should read the value JSON gives of a written document as the document", () => {
    const value: unknown = JSON.parse(serializeDocument(DOCUMENT));

    expect(readDocument(value)).toEqual([null, DOCUMENT]);
  });

  it("should read a document that is part of a larger value, without it being written out again", () => {
    const project: unknown = JSON.parse(`{"version":3,"document":${serializeDocument(DOCUMENT)},"editor":{"hidden":["a"]}}`);
    const [error, document] = readDocument((project as { document: unknown }).document);

    expect(error).toBeNull();
    expect(document).toEqual(DOCUMENT);
  });

  it("should read a document the model made as that document", () => {
    expect(readDocument(DOCUMENT)).toEqual([null, DOCUMENT]);
  });

  it("should share nothing with the value it reads, and leave it as it is", () => {
    const value = JSON.parse(serializeDocument(DOCUMENT)) as IDocument;
    const before = JSON.stringify(value);
    const [, document] = readDocument(value);

    expect(JSON.stringify(value)).toBe(before);
    expect(document).not.toBe(value);
    expect(document?.textdraws).not.toBe(value.textdraws);
    expect(document?.textdraws[1]).not.toBe(value.textdraws[1]);
    expect(document?.textdraws[1]?.position).not.toBe(value.textdraws[1]?.position);
    expect(document?.textdraws[3]?.preview).not.toBe(value.textdraws[3]?.preview);
    expect(document?.textdraws[3]?.preview.rotation).not.toBe(value.textdraws[3]?.preview.rotation);
    expect(document?.textdraws[3]?.preview.vehicleColors).not.toBe(value.textdraws[3]?.preview.vehicleColors);
  });

  it("should leave out whatever the record does not hold", () => {
    const value = { ...DOCUMENT, saved: "today", textdraws: DOCUMENT.textdraws.map(textdraw => ({ ...textdraw, hidden: true })) };

    expect(readDocument(value)).toEqual([null, DOCUMENT]);
  });

  it("should bring a float to the float32 nearest to it and every zero to the one without a sign", () => {
    const [first] = DOCUMENT.textdraws;
    const [error, document] = readDocument({ ...DOCUMENT, textdraws: [{ ...first, position: { x: 317.8, y: -0 }, shadow: -0, color: -0 }] });
    const [textdraw] = document?.textdraws ?? [];

    expect(error).toBeNull();
    expect(textdraw?.position.x).toBe(Math.fround(317.8));
    expect([textdraw?.position.y, textdraw?.shadow, textdraw?.color].filter(value => !Object.is(value, 0))).toEqual([]);
  });

  it("should tell the same problems as the text of the value does, in the same words", () => {
    const texts = [
      "null",
      "[]",
      "42",
      "{\"version\":2,\"name\":5}",
      "{\"version\":1}",
      "{\"version\":1,\"name\":5,\"textdraws\":{}}",
      writeWithout("textdraws.1.preview.zoom"),
      writeWith({ "name": 5, "textdraws.0.id": 1, "textdraws.0.position.x": "left", "textdraws.1.id": "a", "textdraws.2": "gIcon", "textdraws.3.font": 9, "textdraws.3.color": -1, "textdraws.3.preview.vehicleColors": [1] }),
    ];

    for (const text of texts) {
      const [parsed] = parseDocument(text);
      const [error, document] = readDocument(JSON.parse(text));

      expect(error).toBeInstanceOf(DocumentError);
      expect(error?.problems).toEqual(parsed?.problems);
      expect(error?.message).toBe(parsed?.message);
      expect(document).toBeNull();
    }
  });

  it("should tell where a problem is in the document, not in what the document was part of", () => {
    const project = { document: { ...DOCUMENT, textdraws: [{ ...DOCUMENT.textdraws[0], useBox: "yes" }] } };

    expect(readDocument(project.document)[0]?.problems).toEqual([{ path: "textdraws[0].useBox", message: "expected true or false" }]);
  });

  it("should refuse what JSON never gives: a value that is not there, a number that is not finite, a function", () => {
    const [first] = DOCUMENT.textdraws;

    expect(readDocument(undefined)[0]?.problems).toEqual([{ path: "", message: "expected an object" }]);
    expect(readDocument(() => DOCUMENT)[0]?.problems).toEqual([{ path: "", message: "expected an object" }]);
    expect(readDocument({ ...DOCUMENT, textdraws: [{ ...first, shadow: Number.NaN, outline: Number.POSITIVE_INFINITY, position: { x: Number.NEGATIVE_INFINITY, y: 0 }, text: undefined }] })[0]?.problems).toEqual([
      { path: "textdraws[0].text", message: "expected a string" },
      { path: "textdraws[0].position.x", message: "expected a finite number" },
      { path: "textdraws[0].shadow", message: "expected a finite number" },
      { path: "textdraws[0].outline", message: "expected a finite number" },
    ]);
  });

  it("should refuse a list of TextDraws with a place that holds nothing, which JSON never gives either", () => {
    const [first, second] = DOCUMENT.textdraws;
    const textdraws: Array<unknown> = [first];

    textdraws[2] = second;

    const [error, document] = readDocument({ ...DOCUMENT, textdraws });

    expect(1 in textdraws).toBe(false);
    expect(error?.problems).toEqual([{ path: "textdraws[1]", message: "expected an object" }]);
    expect(document).toBeNull();
  });
});

describe("the copies of a document", () => {
  const COPIED = createDocument({
    name: "Shop",
    textdraws: [
      createTextDraw({ id: "back", name: "back", group: "buy", part: "back" }),
      createTextDraw({ id: "label", name: "label", group: "text", part: "label", own: ["text", "color"] }),
    ],
    groups: [
      { id: "buy", name: "Buy", group: null, copy: { prefab: "button", name: "Button", version: 5, place: { x: Math.fround(100.1), y: 40 }, scale: { x: 1, y: 1.5 }, without: ["icon"], isArranged: true } },
      { id: "text", name: "Text", group: "buy", part: "text" },
    ],
  });

  /**
   * @description
   * Read the document with something of its group replaced
   *
   * @param change - Changes the saved groups and TextDraws
   * @returns What is wrong with it, or the document
   */
  const read = (change: (saved: { groups: Array<Record<string, unknown>>; textdraws: Array<Record<string, unknown>> }) => void) => {
    const saved = JSON.parse(serializeDocument(COPIED)) as { groups: Array<Record<string, unknown>>; textdraws: Array<Record<string, unknown>> };

    change(saved);

    return readDocument(saved);
  };

  it("should be saved with the prefab they are of, their place as a decimal, and what of them is their own", () => {
    const text = serializeDocument(COPIED);

    expect(JSON.parse(text)).toMatchObject({
      textdraws: [{ part: "back" }, { part: "label", own: ["text", "color"] }],
      groups: [{ copy: { prefab: "button", version: 5, place: { x: 100.1, y: 40 }, without: ["icon"], isArranged: true } }, { part: "text" }],
    });
    expect(parseDocument(text)).toEqual([null, COPIED]);
  });

  it("should say nothing where there are none", () => {
    expect(serializeDocument(DOCUMENT)).not.toMatch(/"(?:copy|part|own)"/);
  });

  it("should be read by an editor that knows nothing of a field of them, which leaves it out", () => {
    const [, document] = read(({ textdraws }) => Object.assign(textdraws[1] ?? {}, { own: ["blur", "text"] }));

    expect(document?.textdraws[1]?.own).toEqual(["text"]);
  });

  it("should tell what of them is not as it is saved", () => {
    expect(read(({ groups }) => Object.assign(groups[0] ?? {}, { copy: 4 }))[0]?.problems[0]).toEqual({ path: "groups[0].copy", message: "expected an object" });
    expect(read(({ groups }) => Object.assign(groups[0]?.copy as object, { version: "5", without: [4] }))[0]?.problems).toEqual([
      { path: "groups[0].copy.version", message: "expected a finite number" },
      { path: "groups[0].copy.without[0]", message: "expected a string" },
    ]);
    expect(read(({ textdraws }) => Object.assign(textdraws[1] ?? {}, { part: 4, own: "text" }))[0]?.problems).toEqual([
      { path: "textdraws[1].part", message: "expected a string" },
      { path: "textdraws[1].own", message: "expected a list" },
    ]);
  });
});

describe("the palettes of a document", () => {
  const PAINTED = paint([SHOP], { id: "title", color: 0xF2C14EFF, named: { color: follow("gold") } }, { id: "back", boxColor: 0x10141FE0, named: { boxColor: follow("ink", 0xE0) } }, { id: "free", color: 0xF2C14EFF });

  /**
   * @description
   * Read the document with something of it replaced
   *
   * @param change - Changes the document as it is saved
   * @returns What is wrong with it, or the document
   */
  const read = (change: (saved: { palettes: Array<Record<string, unknown>>; textdraws: Array<Record<string, unknown>> }) => void) => {
    const saved = JSON.parse(serializeDocument(PAINTED)) as Parameters<typeof change>[0];

    change(saved);

    return readDocument(saved);
  };

  it("should be read back as they were written, with what follows them", () => {
    expect(parseDocument(serializeDocument(PAINTED))).toEqual([null, PAINTED]);
    expect(readDocument(JSON.parse(JSON.stringify(toWrittenDocument(PAINTED))))).toEqual([null, PAINTED]);
  });

  it("should be written behind everything else, and what a color follows only where it follows one", () => {
    const saved = JSON.parse(serializeDocument(PAINTED)) as { palettes: unknown; textdraws: ReadonlyArray<object> };

    expect(Object.keys(saved)).toEqual(["version", "name", "textdraws", "palettes"]);
    expect(saved.palettes).toEqual([{ id: "shop", name: "shop", colors: [{ id: "gold", name: "gold", color: 0xF2C14EFF }, { id: "ink", name: "ink", color: 0x10141FFF }] }]);
    expect(saved.textdraws.map(textdraw => Object.keys(textdraw).at(-1))).toEqual(["named", "named", "preview"]);
    expect(saved.textdraws[1]).toMatchObject({ named: { boxColor: { palette: "shop", color: "ink", alpha: 224 } } });
  });

  it("should not be written where there are none, so that such a document is the text it always was", () => {
    expect(serializeDocument(DOCUMENT)).not.toMatch(/palette|named/);
    expect(Object.keys(toWrittenDocument(DOCUMENT))).toEqual(["version", "name", "textdraws"]);
  });

  it("should be left out by whoever does not know them, with every color in place", () => {
    const { palettes: _palettes, ...rest } = JSON.parse(serializeDocument(PAINTED)) as { palettes: unknown; textdraws: ReadonlyArray<Record<string, unknown>> };
    const [error, older] = readDocument({ ...rest, textdraws: rest.textdraws.map(({ named: _named, ...textdraw }) => textdraw) });

    expect(error).toBeNull();
    expect(older?.textdraws.map(({ boxColor, color }) => [color, boxColor])).toEqual(PAINTED.textdraws.map(({ boxColor, color }) => [color, boxColor]));
  });

  it("should never have a color look other than it was saved: what it follows goes where it is not there or comes to another number", () => {
    const said = (change: Parameters<typeof read>[0]) => read(change)[1]?.textdraws.map(({ color, named }) => [color, named]).slice(0, 1);

    expect(said(({ textdraws }) => Object.assign(textdraws[0] ?? {}, { color: 1 }))).toEqual([[1, undefined]]);
    expect(said(saved => Object.assign(saved, { palettes: [] }))).toEqual([[0xF2C14EFF, undefined]]);
    expect(said(({ palettes }) => (palettes[0]!.colors as Array<unknown>).shift())).toEqual([[0xF2C14EFF, undefined]]);

    for (const named of [4, null, [], { color: 4 }, { color: { palette: "shop" } }, { color: { palette: "shop", color: "gold", alpha: 256 } }, { color: { palette: "shop", color: "gold", alpha: 1.5 } }, { text: follow("gold") }]) {
      expect(said(({ textdraws }) => Object.assign(textdraws[0] ?? {}, { named })), JSON.stringify(named)).toEqual([[0xF2C14EFF, undefined]]);
    }
  });

  it("should tell of an id that is there twice, and of what is no palette", () => {
    const problems = (change: Parameters<typeof read>[0]) => read(change)[0]?.problems.map(({ message, path }) => `${path}: ${message}`);

    expect(problems(({ palettes }) => palettes.push({ ...palettes[0] }))).toEqual(["palettes[1].id: expected an id that no palette before it has"]);
    expect(problems(({ palettes }) => (palettes[0]!.colors as Array<unknown>).push({ id: "gold", name: "other", color: 1 }))).toEqual(["palettes[0].colors[2].id: expected an id that no color of the palette before it has"]);
    expect(problems(saved => Object.assign(saved, { palettes: 4 }))).toEqual(["palettes: expected a list"]);
    expect(problems(({ palettes }) => palettes.push({ id: "b", name: "b", colors: [{ id: "c", name: 4, color: -1 }] }))).toEqual(["palettes[1].colors[0].name: expected a string", "palettes[1].colors[0].color: expected a color, a whole number from 0 to 4294967295"]);
    expect(problems(({ palettes }) => palettes.push(null as never))?.[0]).toBe("palettes[1]: expected an object");
  });

  it("should have a name a color cannot have made one, and one that is there already told apart", () => {
    const [, document] = read(({ palettes }) => Object.assign(palettes[0]!, { colors: [["a", "my gold!"], ["b", "GOLD"], ["c", "gold"], ["d", "9mm"], ["e", ""]].map(([id, name]) => ({ id, name, color: 1 })) }));

    expect(document?.palettes[0]?.colors.map(({ name }) => name)).toEqual(["my_gold_", "GOLD", "gold_2", "_9mm", "color"]);
  });

  it("should be no more than a document holds, with what follows the rest free", () => {
    const many = Array.from({ length: MAX_PALETTES + 3 }, (_, index) => toPalette(`p${index}`, { a: 1 }));
    const [error, document] = readDocument({ version: 1, name: "", textdraws: [createTextDraw({ id: "x", name: "x", color: 1, named: { color: { palette: `p${MAX_PALETTES}`, color: "a" } } })], palettes: many });
    const colors = Object.fromEntries(Array.from({ length: MAX_PALETTE_COLORS + 3 }, (_, index) => [`c${index}`, index]));

    expect(error).toBeNull();
    expect(document?.palettes).toHaveLength(MAX_PALETTES);
    expect(document?.textdraws[0]).toMatchObject({ color: 1 });
    expect(document?.textdraws[0]).not.toHaveProperty("named");
    expect(readPalette(toPalette("p", colors))?.colors).toHaveLength(MAX_PALETTE_COLORS);
  });

  it("should each be read by itself as well, and be none where something of it is not one", () => {
    expect(readPalette(JSON.parse(JSON.stringify(SHOP)))).toEqual(SHOP);

    for (const value of [null, 4, [], {}, { id: "a", name: "a" }, { ...SHOP, id: 4 }, { ...SHOP, colors: [{ id: "a", name: "a", color: "red" }] }]) {
      expect(readPalette(value)).toBeNull();
    }
  });
});

describe("what a color follows, read by itself", () => {
  it("should be the palette, the color and the alpha, and nothing where the value does not say them", () => {
    expect(readNamedColor({ palette: "shop", color: "gold", alpha: 128, more: 1 })).toEqual({ palette: "shop", color: "gold", alpha: 128 });
    expect(readNamedColor({ palette: "shop", color: "gold" })).toEqual({ palette: "shop", color: "gold" });
    expect([null, "gold", { palette: "shop" }, { palette: "shop", color: "gold", alpha: 256 }].map(value => readNamedColor(value))).toEqual([undefined, undefined, undefined, undefined]);
  });
});

describe("what is ready-made in a document", () => {
  /**
   * @description
   * Read a document with a button once what is written of the button was changed
   *
   * @param change - Changes it
   * @returns What was read
   */
  const read = (change: (piece: Record<string, unknown>, group: Record<string, unknown>) => void): ReturnType<typeof readDocument> => {
    const saved = JSON.parse(serializeDocument(toButtonDocument())) as { groups: Array<{ piece: Record<string, unknown> }> };

    change(saved.groups[0]!.piece, saved.groups[0]!);

    return readDocument(saved);
  };

  it("should be read as it was written, its parts among it", () => {
    const document = toButtonDocument({ without: ["button_sides"], isArranged: true, named: { color: follow("gold") }, values: { ...toButton().values, color: SHOP.colors[0]!.color } }, [SHOP]);

    expect(parseDocument(serializeDocument(document))).toEqual([null, document]);
    expect(document.textdraws.map(({ part }) => part)).toEqual(["button_fill", "button_label", undefined]);
    expect(JSON.parse(serializeDocument(document))).toMatchObject({ groups: [{ piece: { kind: "button", place: { x: 200, y: 140.1 }, values: { "text": "Button", "text-color": 0xFFFFFFFF, "corner": 6 } } }] });
  });

  it("should not be told of where there is none, so that such a document is written as it was before", () => {
    expect(serializeDocument(createDocument({ name: "Shop", groups: [{ id: "a", name: "a", group: null }], textdraws: [createTextDraw({ id: "x", name: "x", group: "a" })] }))).not.toMatch(/piece|part|own/);
  });

  it("should be a plain group where something of it is not so, and never keep the document from being read", () => {
    const wrong: ReadonlyArray<Parameters<typeof read>[0]> = [
      piece => Object.assign(piece, { kind: "sofa" }),
      piece => Object.assign(piece, { version: 2 }),
      piece => Object.assign(piece, { version: 0 }),
      piece => Object.assign(piece, { version: "1" }),
      piece => Object.assign(piece, { size: { x: 0, y: 24 } }),
      piece => Object.assign(piece, { size: { x: 80, y: 1e300 } }),
      piece => Object.assign(piece, { place: null }),
      piece => Object.assign(piece, { screen: { width: 1920, height: 0 } }),
      piece => Object.assign(piece, { screen: null }),
      piece => Object.assign(piece, { values: [] }),
      piece => Object.assign(piece, { values: { corner: "6" } }),
      piece => Object.assign(piece, { values: { corner: 1000 } }),
      piece => Object.assign(piece, { without: "none" }),
      piece => Object.assign(piece, { isArranged: 1 }),
      (_, group) => Object.assign(group, { piece: "button" }),
      (_, group) => Object.assign(group, { piece: null }),
    ];

    for (const change of wrong) {
      const [error, document] = read(change);

      expect(error).toBeNull();
      expect(document?.groups).toEqual([{ id: "buy", name: "Buy", group: null }]);
      expect(document?.textdraws.every(textdraw => !("part" in textdraw) && !("own" in textdraw))).toBe(true);
    }
  });

  it("should start with what it does not say of itself, and forget what it has no use for", () => {
    const [, document] = read(piece => Object.assign(piece, { values: { corner: 3, steps: 9 }, named: { color: { palette: "gone", color: "x" }, corner: follow("gold"), text: 4 } }));

    expect(document?.groups[0]?.piece?.values).toEqual({ ...toButton().values, corner: 3 });
    expect(document?.groups[0]?.piece).not.toHaveProperty("named");
  });

  it("should be none in a copy of a prefab, which a group is before it is anything else", () => {
    const [, document] = read((_, group) => Object.assign(group, { copy: { prefab: "p", name: "P", version: 1, place: { x: 0, y: 0 }, scale: { x: 1, y: 1 }, without: [], isArranged: false } }));

    expect(document?.groups[0]).not.toHaveProperty("piece");
    expect(document?.groups[0]).toHaveProperty("copy");
  });
});
