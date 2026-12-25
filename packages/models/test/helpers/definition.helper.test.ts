import type { IDefinitionFile } from "../../src/types/definition-file.type.ts";

import { describe, expect, it } from "vitest";

import { parseDefinitionFile } from "../../src/helpers/definition.helper.ts";
import { toText } from "../builders/bytes.builder.ts";



/**
 * @description
 * Read a definition file from its lines, which are ended as the game's own files end them
 *
 * @param lines - The lines of the file
 * @returns What the reader gives for the file
 */
function read(...lines: ReadonlyArray<string>): IDefinitionFile {
  return parseDefinitionFile(Uint8Array.from(toText(lines.join("\r\n"))));
}

describe("parseDefinitionFile", () => {
  it("should read an object: its number, its two names, its draw distance and its flags", () => {
    expect(read("objs", "1500, crate, crates, 150, 4", "1501, fence, fences, 299.5, 2097152", "end")).toEqual({
      models: [
        { kind: "objs", id: 1500, modelName: "crate", dictionaryName: "crates", drawDistance: 150, flags: 4 },
        { kind: "objs", id: 1501, modelName: "fence", dictionaryName: "fences", drawDistance: 299.5, flags: 2097152 },
      ],
      parents: [],
      problems: [],
    });
  });

  it("should read an object that is shown during a part of the day, whose line ends with two hours", () => {
    expect(read("tobj", "1600, lamp_on, lamps, 100, 128, 20, 6", "end").models).toEqual([
      { kind: "tobj", id: 1600, modelName: "lamp_on", dictionaryName: "lamps", drawDistance: 100, flags: 128 },
    ]);
  });

  it("should read a weapon, a clump and a clump that can be animated", () => {
    const file = read(
      "weap",
      "330, bat, batdict, null, 1, 50",
      "end",
      "hier",
      "310, crane, cranes",
      "end",
      "anim",
      "2900, flag, flags, flagwave, 120, 4",
      "2901, door, doors, null, 80, 0",
      "end",
    );

    expect(file.problems).toEqual([]);
    expect(file.models).toEqual([
      { kind: "weap", id: 330, modelName: "bat", dictionaryName: "batdict", drawDistance: 50 },
      { kind: "hier", id: 310, modelName: "crane", dictionaryName: "cranes" },
      { kind: "anim", id: 2900, modelName: "flag", dictionaryName: "flags", animationFile: "flagwave", drawDistance: 120, flags: 4 },
      { kind: "anim", id: 2901, modelName: "door", dictionaryName: "doors", animationFile: null, drawDistance: 80, flags: 0 },
    ]);
  });

  it("should take the word null for no animation file only as it is written", () => {
    expect(read("anim", "2900, flag, flags, NULL, 120, 4", "end").models[0]).toMatchObject({ animationFile: "NULL" });
  });

  it("should read a vehicle: its kind, its handling name, its component rules in hexadecimal and its wheels", () => {
    expect(read("cars", "700, kart2, kartdict, car, KART2, KART_2, null, normal, 10, 0, 2ff0, -1, 0.5, 0.75, 0", "end")).toEqual({
      models: [{
        kind: "cars",
        id: 700,
        modelName: "kart2",
        dictionaryName: "kartdict",
        vehicleKind: "car",
        handlingName: "KART2",
        componentRules: 0x2FF0,
        wheels: { model: -1, frontSize: 0.5, rearSize: 0.75 },
      }],
      parents: [],
      problems: [],
    });
  });

  it("should read each of the twelve kinds of vehicle", () => {
    const kinds = ["car", "mtruck", "quad", "heli", "plane", "boat", "train", "f_heli", "f_plane", "bike", "bmx", "trailer"];
    const file = read("cars", ...kinds.map((kind, index) => `${700 + index}, v, d, ${kind}, H, G, null, normal, 10, 0, 0, -1, 1, 1, 0`), "end");

    expect(file.problems).toEqual([]);
    expect(file.models.map(model => (model.kind === "cars" ? model.vehicleKind : null))).toEqual(kinds);
  });

  it("should give a vehicle whose line stops before its wheels none", () => {
    const [whole, noSizes, noRear, noWheels] = read(
      "cars",
      "700, a, d, boat, H, G, null, ignore, 10, 0, 0, 25, 1, 0.5",
      "701, a, d, boat, H, G, null, ignore, 10, 0, 0, 25",
      "702, a, d, boat, H, G, null, ignore, 10, 0, 0, 25, 1",
      "703, a, d, boat, H, G, null, ignore, 10, 0, 0",
      "end",
    ).models;

    expect(whole).toMatchObject({ id: 700, wheels: { model: 25, frontSize: 1, rearSize: 0.5 } });
    expect(noSizes).toMatchObject({ id: 701, wheels: null });
    expect(noRear).toMatchObject({ id: 702, wheels: null });
    expect(noWheels).toMatchObject({ id: 703, wheels: null });
  });

  it("should read a skin and the animation group it stands in", () => {
    expect(read("peds", "290, sailor, sailor, CIVMALE, STAT_STREET_GUY, man, 110F, 0, null, 6, 7, PED_TYPE_GEN, VOICE_A, VOICE_B", "291, nurse, nurse, CIVFEMALE, STAT_GIRL, woman", "end").models).toEqual([
      { kind: "peds", id: 290, modelName: "sailor", dictionaryName: "sailor", animationGroup: "man" },
      { kind: "peds", id: 291, modelName: "nurse", dictionaryName: "nurse", animationGroup: "woman" },
    ]);
  });

  it("should read the parents a file gives texture dictionaries", () => {
    expect(read("txdp", "shopfront, shops", "shops, generic", "end")).toEqual({
      models: [],
      parents: [{ name: "shopfront", parentName: "shops" }, { name: "shops", parentName: "generic" }],
      problems: [],
    });
  });

  it("should split a line at commas, spaces or tabs alike, with or without a carriage return", () => {
    const bytes = Uint8Array.from(toText("objs\n1500,crate,crates,150,4\n\t1501 \tfence  fences\t150 , 0\r\n,,1502,,gate,,gates,,150,,0\nend\n"));

    expect(parseDefinitionFile(bytes).models.map(model => [model.id, model.modelName, model.dictionaryName])).toEqual([
      [1500, "crate", "crates"],
      [1501, "fence", "fences"],
      [1502, "gate", "gates"],
    ]);
  });

  it("should skip empty lines and comments, in a section and outside one", () => {
    const file = read("# objects of the docks", "", "objs", "# a crate", "", "   ", "1500, crate, crates, 150, 4", "#end", "1501, fence, fences, 150, 0", "end", "# done");

    expect(file.models.map(model => model.id)).toEqual([1500, 1501]);
    expect(file.problems).toEqual([]);
  });

  it("should pass over the lines that stand outside a section", () => {
    const file = read("1500, crate, crates, 150, 4", "version 2", "end", "objs", "1501, fence, fences, 150, 0", "end", "1502, gate, gates, 150, 0");

    expect(file.models.map(model => model.id)).toEqual([1501]);
    expect(file.problems).toEqual([]);
  });

  it("should open a section by the first four characters of a line, whatever follows them", () => {
    expect(read("objsolete", "1500, crate, crates, 150, 4", "end").models.length).toBe(1);
    expect(read("cars # the vehicles", "700, a, d, bike, H, G, null, ignore, 10, 0, 0", "end").models.length).toBe(1);
    expect(read("OBJS", "1500, crate, crates, 150, 4", "end").models).toEqual([]);
    expect(read("obj", "1500, crate, crates, 150, 4", "end").models).toEqual([]);
  });

  it("should close a section at a line that starts with end, whatever follows it", () => {
    const file = read("objs", "1500, crate, crates, 150, 4", "endless", "1501, fence, fences, 150, 0", "hier", "310, crane, cranes", "end of file");

    expect(file.models.map(model => model.id)).toEqual([1500, 310]);
  });

  it("should take the name of a section for a line of the section that is open", () => {
    const file = read("hier", "310, crane, cranes", "objs", "311, hook, cranes", "end");

    expect(file.models.map(model => model.id)).toEqual([310, 311]);
    expect(file.problems).toEqual([{ line: 3, message: "A line of the section hier holds 3 values at the least, and this one holds fewer" }]);
  });

  it("should pass over the sections a preview has no use for, whatever their lines hold", () => {
    const file = read("path", "1500, crate, crates, 150, 4", "end", "2dfx", "1501, 0, 0, 0, 255, 255, 255, 200, 0", "nonsense", "end", "objs", "1502, gate, gates, 150, 0", "end");

    expect(file).toEqual({
      models: [{ kind: "objs", id: 1502, modelName: "gate", dictionaryName: "gates", drawDistance: 150, flags: 0 }],
      parents: [],
      problems: [],
    });
  });

  it("should read a file that leaves its last section open", () => {
    expect(read("objs", "1500, crate, crates, 150, 4").models.length).toBe(1);
  });

  it("should give nothing for a file that declares nothing", () => {
    expect(parseDefinitionFile(new Uint8Array(0))).toEqual({ models: [], parents: [], problems: [] });
    expect(read("# nothing", "objs", "end")).toEqual({ models: [], parents: [], problems: [] });
  });

  it("should read an object's line in the older form: a count after the dictionary name, that many draw distances, then the flags", () => {
    const file = read("objs", "1500, crate, crates, 1, 150, 4", "1501, fence, fences, 2, 100.5, 300, 8", "1502, gate, gates, 3, 50, 100, 300, 64", "end");

    expect(file.problems).toEqual([]);
    expect(file.models).toEqual([
      { kind: "objs", id: 1500, modelName: "crate", dictionaryName: "crates", drawDistance: 150, flags: 4 },
      { kind: "objs", id: 1501, modelName: "fence", dictionaryName: "fences", drawDistance: 100.5, flags: 8 },
      { kind: "objs", id: 1502, modelName: "gate", dictionaryName: "gates", drawDistance: 50, flags: 64 },
    ]);
  });

  it("should read the older form for an object shown during a part of the day too", () => {
    const file = read("tobj", "1600, lamp_on, lamps, 1, 100, 128, 20, 6", "1601, sign_on, signs, 2, 60, 200, 4", "end");

    expect(file.problems).toEqual([]);
    expect(file.models).toEqual([
      { kind: "tobj", id: 1600, modelName: "lamp_on", dictionaryName: "lamps", drawDistance: 100, flags: 128 },
      { kind: "tobj", id: 1601, modelName: "sign_on", dictionaryName: "signs", drawDistance: 60, flags: 4 },
    ]);
  });

  it("should read a line of the newer form in the older one when its draw distance is below 4, as the game does", () => {
    const [object] = read("objs", "1500, crate, crates, 2.5, 4", "end").models;

    expect(object).toEqual({ kind: "objs", id: 1500, modelName: "crate", dictionaryName: "crates", drawDistance: 0.5, flags: 4 });
    expect(read("objs", "1500, crate, crates, 4, 0", "end").models[0]).toMatchObject({ drawDistance: 4, flags: 0 });
  });

  it("should give an older line that stops before its flags the flags the first reading took: its draw distance as a whole number", () => {
    const file = read("objs", "1500, crate, crates, 1, 100", "1501, fence, fences, 2, 150.5, 300", "end");

    expect(file.problems).toEqual([]);
    expect(file.models).toEqual([
      { kind: "objs", id: 1500, modelName: "crate", dictionaryName: "crates", drawDistance: 100, flags: 100 },
      { kind: "objs", id: 1501, modelName: "fence", dictionaryName: "fences", drawDistance: 150.5, flags: 150 },
    ]);
  });

  it("should keep the draw distance of the first reading when the count of the older form is not 1, 2 or 3", () => {
    const file = read("tobj", "1600, lamp_on, lamps, 100, 128", "1601, sign_on, signs, 0, 50, 7", "end");

    expect(file.problems).toEqual([]);
    expect(file.models).toEqual([
      { kind: "tobj", id: 1600, modelName: "lamp_on", dictionaryName: "lamps", drawDistance: 100, flags: 128 },
      { kind: "tobj", id: 1601, modelName: "sign_on", dictionaryName: "signs", drawDistance: 0, flags: 50 },
    ]);
  });

  it("should take the flags of an object for 0 and say so when its line gives none at all", () => {
    const file = read("objs", "1500, crate, crates, 150", "1501, fence, fences, 3", "1502, gate, gates, 1, 80", "end");

    expect(file.models).toEqual([
      { kind: "objs", id: 1500, modelName: "crate", dictionaryName: "crates", drawDistance: 150, flags: 0 },
      { kind: "objs", id: 1501, modelName: "fence", dictionaryName: "fences", drawDistance: 3, flags: 0 },
      { kind: "objs", id: 1502, modelName: "gate", dictionaryName: "gates", drawDistance: 80, flags: 80 },
    ]);
    expect(file.problems).toEqual([
      { line: 2, message: "The line gives the object no flags, where the game has whatever its memory held: they are taken for 0" },
      { line: 3, message: "The line gives the object no flags, where the game has whatever its memory held: they are taken for 0" },
    ]);
  });

  it("should give no object for a line the game reads in neither form, and say why", () => {
    const file = read("objs", "1500, crate, crates", "1501", "1502, fence, fences, .5, 0", "fence", "end");

    expect(file.models).toEqual([]);
    expect(file.problems).toEqual([
      { line: 2, message: "A line of the section objs holds 4 values at the least, and this one holds fewer" },
      { line: 3, message: "A line of the section objs holds 4 values at the least, and this one holds fewer" },
      { line: 4, message: "The game reads the line in the older form of an object's line, which has a whole number after the dictionary name, and finds none" },
      { line: 5, message: "A line of the section objs holds 4 values at the least, and this one holds fewer" },
    ]);
  });

  it("should give no vehicle for a line that stops before its component rules, or names a kind the game does not know", () => {
    const file = read("cars", "700, a, d, car, H, G, null, normal, 10, 0", "701, a, d, hovercraft, H, G, null, normal, 10, 0, 0, -1, 1, 1, 0", "702, a, d, Car, H, G, null, normal, 10, 0, 0", "end");

    expect(file.models).toEqual([]);
    expect(file.problems).toEqual([
      { line: 2, message: "A line of the section cars holds 11 values at the least, and this one holds fewer" },
      { line: 3, message: "The kind of a vehicle is one of car, mtruck, quad, heli, plane, boat, train, f_heli, f_plane, bike, bmx, trailer, and the line says hovercraft" },
      { line: 4, message: "The kind of a vehicle is one of car, mtruck, quad, heli, plane, boat, train, f_heli, f_plane, bike, bmx, trailer, and the line says Car" },
    ]);
  });

  it("should stop reading a vehicle at a frequency that is not a whole number, as the game does", () => {
    const file = read(
      "cars",
      "700, a, d, car, H, G, null, normal, often, 0, 2ff0, -1, 0.5, 0.75, 0",
      "701, a, d, car, H, G, null, normal, 10.5, 0, 2ff0, -1, 0.5, 0.75, 0",
      "702, a, d, car, H, G, null, normal, 10, 0, 2ff0, -1, 0.5, 0.75, 0",
      "end",
    );

    expect(file.models).toMatchObject([{ id: 702, componentRules: 0x2FF0, wheels: { model: -1, frontSize: 0.5, rearSize: 0.75 } }]);
    expect(file.problems).toEqual([
      { line: 2, message: "A line of the section cars holds 11 values at the least, and this one holds fewer" },
      { line: 3, message: "A line of the section cars holds 11 values at the least, and this one holds fewer" },
    ]);
  });

  it("should give no model for a line that holds fewer values than its kind needs", () => {
    const file = read(
      "weap",
      "330, bat, batdict, null, 1",
      "end",
      "hier",
      "310, crane",
      "end",
      "anim",
      "2900, flag, flags, flagwave, 120",
      "end",
      "peds",
      "290, sailor, sailor, CIVMALE, STAT_STREET_GUY",
      "end",
      "txdp",
      "shopfront",
      "end",
    );

    expect(file.models).toEqual([]);
    expect(file.parents).toEqual([]);
    expect(file.problems).toEqual([
      { line: 2, message: "A line of the section weap holds 6 values at the least, and this one holds fewer" },
      { line: 5, message: "A line of the section hier holds 3 values at the least, and this one holds fewer" },
      { line: 8, message: "A line of the section anim holds 6 values at the least, and this one holds fewer" },
      { line: 11, message: "A line of the section peds holds 6 values at the least, and this one holds fewer" },
      { line: 14, message: "A line of the section txdp holds 2 values at the least, and this one holds fewer" },
    ]);
  });

  it("should read the lines after one that gave a problem", () => {
    const file = read("objs", "broken", "1500, crate, crates, 150, 4", "end");

    expect(file.models.map(model => model.id)).toEqual([1500]);
    expect(file.problems.map(problem => problem.line)).toEqual([2]);
  });

  it("should read a number up to the first character that is not part of it, as the game does", () => {
    const [object] = read("objs", "1500abc, crate, crates, 150.5xyz 12", "end").models;

    expect(object).toBeUndefined();
    expect(read("objs", "1500, crate, crates, 150, 4junk", "end").models[0]).toMatchObject({ id: 1500, flags: 4 });
  });

  it("should take the bytes above 127 of a line for spaces, as the game does", () => {
    const bytes = Uint8Array.from([...toText("hier\n310"), 0xA0, ...toText("crane"), 0xFF, ...toText("cranes\nend\n")]);

    expect(parseDefinitionFile(bytes).models).toEqual([{ kind: "hier", id: 310, modelName: "crane", dictionaryName: "cranes" }]);
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = Uint8Array.from(toText("objs\r\n1500, crate, crates, 150, 4\r\nend\r\n"));
    const copy = bytes.slice();

    parseDefinitionFile(bytes);

    expect(bytes).toEqual(copy);
  });
});
