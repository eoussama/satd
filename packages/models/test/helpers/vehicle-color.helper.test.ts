import type { IVehicleColors } from "../../src/types/vehicle-colors.type.ts";

import { describe, expect, it } from "vitest";

import { parseVehicleColors } from "../../src/helpers/vehicle-color.helper.ts";
import { toText } from "../builders/bytes.builder.ts";



/**
 * @description
 * Read a file of vehicle colors from its lines, which are ended as the game's own file ends them
 *
 * @param lines - The lines of the file
 * @returns What the reader gives for the file
 */
function read(...lines: ReadonlyArray<string>): IVehicleColors {
  return parseVehicleColors(Uint8Array.from(toText(lines.join("\r\n"))));
}

/**
 * @description
 * Write the entries of the lists of a file as numbers, for a test to compare
 *
 * @param file - What the reader gave for a file
 * @returns For each list, the name of its model and the four colors of each of its entries
 */
function toLists(file: IVehicleColors): Array<readonly [string, Array<Array<number>>]> {
  return file.models.map(list => [list.modelName, list.entries.map(entry => Array.from(entry))]);
}

describe("parseVehicleColors", () => {
  it("should read the table of colors, each opaque, in the order of the file", () => {
    expect(read("col", "0,0,0\t\t# 0 black", "245,245,245\t# 1 white", "42, 119, 161 # 2 blue", "end")).toEqual({
      colors: [
        { red: 0, green: 0, blue: 0, alpha: 255 },
        { red: 245, green: 245, blue: 245, alpha: 255 },
        { red: 42, green: 119, blue: 161, alpha: 255 },
      ],
      models: [],
      problems: [],
    });
  });

  it("should read the list of a model: its name, then two colors an entry, with 0 for the other two", () => {
    const file = read("car", "kart2, 1,2, 3,4, 5,6", "wagon, 7,7", "end");

    expect(file.problems).toEqual([]);
    expect(toLists(file)).toEqual([
      ["kart2", [[1, 2, 0, 0], [3, 4, 0, 0], [5, 6, 0, 0]]],
      ["wagon", [[7, 7, 0, 0]]],
    ]);
  });

  it("should read the list of a model whose entries have four colors", () => {
    const file = read("car4", "camper2, 1,31,1,0, 1,20,3,9", "end");

    expect(file.problems).toEqual([]);
    expect(toLists(file)).toEqual([["camper2", [[1, 31, 1, 0], [1, 20, 3, 9]]]]);
  });

  it("should tell the section of four colors from the section of two, whose name it starts with", () => {
    const file = read("car", "a, 1,2,3,4", "end", "car4", "b, 1,2,3,4", "end", "cars are fine too", "c, 5,6", "end");

    expect(toLists(file)).toEqual([["a", [[1, 2, 0, 0], [3, 4, 0, 0]]], ["b", [[1, 2, 3, 4]]], ["c", [[5, 6, 0, 0]]]]);
  });

  it("should read 8 entries at the most, of either size", () => {
    const pairs = read("car", `a, ${Array.from({ length: 20 }, (_, index) => index + 1).join(",")}`, "end");
    const quads = read("car4", `b, ${Array.from({ length: 36 }, (_, index) => index + 1).join(",")}`, "end");

    expect(pairs.models[0]?.entries.length).toBe(8);
    expect(Array.from(pairs.models[0]?.entries[7] ?? [])).toEqual([15, 16, 0, 0]);
    expect(quads.models[0]?.entries.length).toBe(8);
    expect(Array.from(quads.models[0]?.entries[7] ?? [])).toEqual([29, 30, 31, 32]);
    expect([...pairs.problems, ...quads.problems]).toEqual([]);
  });

  it("should give a model whose line has no colors an empty list", () => {
    expect(toLists(read("car", "ghost", "end"))).toEqual([["ghost", []]]);
  });

  it("should keep the lists in the order of the file, one for each line, whatever the names", () => {
    expect(toLists(read("car", "a, 1,1", "A, 2,2", "a, 3,3", "end")).map(([name]) => name)).toEqual(["a", "A", "a"]);
  });

  it("should not use the numbers that are left over when the last entry is not whole, and say so", () => {
    const file = read("car", "a, 1,2, 3", "end", "car4", "b, 1,2,3,4, 5,6", "end");

    expect(toLists(file)).toEqual([["a", [[1, 2, 0, 0]]], ["b", [[1, 2, 3, 4]]]]);
    expect(file.problems).toEqual([
      { line: 2, message: "The line gives 3 numbers of colors where an entry has 2, and the game does not use the last 1" },
      { line: 5, message: "The line gives 6 numbers of colors where an entry has 4, and the game does not use the last 2" },
    ]);
  });

  it("should stop reading the colors of a model at the first thing that is not a whole number", () => {
    const file = read("car", "a, 1,2, 3.5,4, 5,6", "b, 1,2 # two of them", "end");

    expect(toLists(file)).toEqual([["a", [[1, 2, 0, 0]]], ["b", [[1, 2, 0, 0]]]]);
    expect(file.problems.map(problem => problem.line)).toEqual([2]);
  });

  it("should keep the values a line of the table does not give as the line before left them, and say so", () => {
    const file = read("col", "200,132,149", "77.93,96", "10,20", "words", "1,2,3", "end");

    expect(file.colors).toEqual([
      { red: 200, green: 132, blue: 149, alpha: 255 },
      { red: 77, green: 132, blue: 149, alpha: 255 },
      { red: 10, green: 20, blue: 149, alpha: 255 },
      { red: 10, green: 20, blue: 149, alpha: 255 },
      { red: 1, green: 2, blue: 3, alpha: 255 },
    ]);
    expect(file.problems).toEqual([
      { line: 3, message: "The line gives 1 of the 3 values of a color, and the game keeps the others as the line before left them" },
      { line: 4, message: "The line gives 2 of the 3 values of a color, and the game keeps the others as the line before left them" },
      { line: 5, message: "The line gives 0 of the 3 values of a color, and the game keeps the others as the line before left them" },
    ]);
  });

  it("should take what a first line of the table does not give for 0", () => {
    expect(read("col", "50", "end").colors).toEqual([{ red: 50, green: 0, blue: 0, alpha: 255 }]);
  });

  it("should keep each value in one byte, as the game does", () => {
    const file = read("col", "256, 300, -1", "end", "car", "a, 257,-2", "end");

    expect(file.colors).toEqual([{ red: 0, green: 44, blue: 255, alpha: 255 }]);
    expect(toLists(file)).toEqual([["a", [[1, 254, 0, 0]]]]);
  });

  it("should carry the whole number a line gave on to the next line, not the byte it was kept in", () => {
    expect(read("col", "300, 300, 300", "5", "end").colors[1]).toEqual({ red: 5, green: 44, blue: 44, alpha: 255 });
  });

  it("should skip empty lines and comments, in a section and outside one", () => {
    const file = read("", "# the colors", "col", "", "  # none yet", "1,2,3", "\t", "#end", "4,5,6", "end", "# done");

    expect(file.colors.length).toBe(2);
    expect(file.problems).toEqual([]);
  });

  it("should pass over the lines that stand outside a section", () => {
    const file = read("1,2,3", "kart2, 1,2", "end", "column", "4,5,6", "end", "7,8,9");

    expect(file.colors).toEqual([{ red: 4, green: 5, blue: 6, alpha: 255 }]);
    expect(file.models).toEqual([]);
  });

  it("should close a section at a line that starts with end, and take the name of a section for a line of the one that is open", () => {
    const file = read("col", "1,2,3", "endless", "car", "a, 1,2", "col", "ending");

    expect(file.colors.length).toBe(1);
    expect(toLists(file)).toEqual([["a", [[1, 2, 0, 0]]], ["col", []]]);
  });

  it("should start looking at a line at its first character above a space", () => {
    const file = read("  \t col", "   9, 8, 7", "\t end", "\tcar", "  kart2 , 1 , 2", "end");

    expect(file.colors).toEqual([{ red: 9, green: 8, blue: 7, alpha: 255 }]);
    expect(toLists(file)).toEqual([["kart2", [[1, 2, 0, 0]]]]);
  });

  it("should not read a value that a byte the game does not take for white space stands before", () => {
    const bytes = Uint8Array.from([...toText("col\n"), 0x01, ...toText("9,8,7\n"), 0xE9, ...toText("6,5,4\nend\n")]);
    const file = parseVehicleColors(bytes);

    expect(file.colors).toEqual([{ red: 0, green: 0, blue: 0, alpha: 255 }, { red: 0, green: 0, blue: 0, alpha: 255 }]);
    expect(file.problems.map(problem => problem.line)).toEqual([2, 3]);
  });

  it("should read a file that has line feeds alone, and one that leaves its last section open", () => {
    const file = parseVehicleColors(Uint8Array.from(toText("col\n1,2,3\nend\ncar\na,1,2")));

    expect(file.colors.length).toBe(1);
    expect(toLists(file)).toEqual([["a", [[1, 2, 0, 0]]]]);
  });

  it("should give nothing for a file that holds nothing", () => {
    expect(parseVehicleColors(new Uint8Array(0))).toEqual({ colors: [], models: [], problems: [] });
    expect(read("# nothing", "col", "end")).toEqual({ colors: [], models: [], problems: [] });
  });

  it("should change nothing of the bytes it is given", () => {
    const bytes = Uint8Array.from(toText("col\r\n1,2,3\r\nend\r\ncar\r\na, 1,2\r\nend\r\n"));
    const copy = bytes.slice();

    parseVehicleColors(bytes);

    expect(bytes).toEqual(copy);
  });
});
