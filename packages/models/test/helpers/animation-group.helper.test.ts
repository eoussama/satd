import type { IAnimationGroups } from "../../src/types/animation-group.type.ts";

import { describe, expect, it } from "vitest";

import { findAnimationGroup, parseAnimationGroups } from "../../src/helpers/animation-group.helper.ts";
import { toText } from "../builders/bytes.builder.ts";



/**
 * @description
 * Read a list of animation groups from its lines
 *
 * @param lines - The lines of the list
 * @returns What the list holds
 */
function read(...lines: ReadonlyArray<string>): IAnimationGroups {
  return parseAnimationGroups(Uint8Array.from(toText(lines.join("\r\n"))));
}

describe("parseAnimationGroups", () => {
  it("should read each group with its name, its file and its animations", () => {
    expect(read("# groups", "", "walkers, legs, walkcycle, 2", "\tstep_one ", "\tstep_two", "end", "", "runners, arms, walkcycle, 1", "\trun", "end", "")).toEqual({
      groups: [
        { name: "walkers", fileName: "legs", animations: ["step_one", "step_two"] },
        { name: "runners", fileName: "arms", animations: ["run"] },
      ],
      problems: [],
    });
  });

  it("should skip a comment and an empty line inside a group", () => {
    expect(read("walkers legs x 2", "one", "# two", "", "  ", "three", "end").groups).toEqual([{ name: "walkers", fileName: "legs", animations: ["one", "three"] }]);
  });

  it("should take the first word of a line for a name, and end a group at the word end alone", () => {
    expect(read("walkers legs x 3", "one two", "ending", "END", "end of it").groups[0]?.animations).toEqual(["one", "ending", "END"]);
  });

  it("should leave out the names beyond the number the group gives, and say so", () => {
    expect(read("walkers legs x 1", "one", "two", "end")).toEqual({
      groups: [{ name: "walkers", fileName: "legs", animations: ["one"] }],
      problems: [{ line: 1, message: "The group walkers says it has 1 animations and lists 2" }],
    });
    expect(read("walkers legs x -1", "one", "end").groups[0]?.animations).toEqual([]);
  });

  it("should say of a group that lists fewer names than it counts", () => {
    expect(read("#", "walkers legs x 3", "one", "end").problems).toEqual([{ line: 2, message: "The group walkers says it has 3 animations and lists 1" }]);
  });

  it("should give no group for a first line that lacks a value, and read the next group all the same", () => {
    expect(read("walkers legs x", "one", "end", "runners arms x 1", "run", "end")).toEqual({
      groups: [{ name: "runners", fileName: "arms", animations: ["run"] }],
      problems: [{ line: 1, message: "The first line of a group holds a name, the name of a file, a word and a number, and this one does not" }],
    });
  });

  it("should give the last group of a file that ends before the group does", () => {
    expect(read("walkers legs x 1", "one").groups).toEqual([{ name: "walkers", fileName: "legs", animations: ["one"] }]);
  });

  it("should give no group for a file that holds none", () => {
    expect(parseAnimationGroups(new Uint8Array(0))).toEqual({ groups: [], problems: [] });
  });
});

describe("findAnimationGroup", () => {
  it("should find a group by its name, with regard to case", () => {
    const list = read("walkers legs x 1", "one", "end");

    expect(findAnimationGroup(list, "walkers")?.fileName).toBe("legs");
    expect(findAnimationGroup(list, "Walkers")).toBeNull();
  });

  it("should take the first of two groups of one name", () => {
    expect(findAnimationGroup(read("walkers legs x 1", "one", "end", "walkers arms x 1", "two", "end"), "walkers")?.fileName).toBe("legs");
  });

  it("should know the group of the player, which the game has built in and looks at first", () => {
    expect(findAnimationGroup(read(), "player")?.fileName).toBe("ped");
    expect(findAnimationGroup(read("player legs x 1", "one", "end"), "player")?.fileName).toBe("ped");
  });
});
