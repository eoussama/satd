import type { IWritten } from "../types/typing.type.ts";

import { describe, expect, it } from "vitest";

import { typed } from "../../test/typing.ts";
import { readWritten } from "./beside.helper.ts";



/**
 * @description
 * Write the codes down that are written out at the caret
 *
 * @param written - The codes, or null when none is
 * @returns Those before the caret, the one that is selected and those after it, what is wrong with a mark of its own
 */
function list(written: IWritten | null): unknown {
  const write = ({ isWrong, text }: IWritten["before"][number]): string => `${text}${isWrong ? " wrong" : ""}`;

  return written === null ? null : [written.before.map(write), written.selected === null ? null : write(written.selected), written.after.map(write)];
}

describe("the codes that are written out at the caret", () => {
  it("should be those right beside it, each on its side", () => {
    expect(list(readWritten(typed("A~r~B", 4)))).toEqual([["~r~"], null, []]);
    expect(list(readWritten(typed("A~r~B", 1)))).toEqual([[], null, ["~r~"]]);
    expect(list(readWritten(typed("~r~~h~~u~", 3)))).toEqual([["~r~"], null, ["~h~", "~u~"]]);
  });

  it("should be none beside a letter or a new line, and none past one", () => {
    expect(readWritten(typed("A~r~BC", 5))).toBeNull();
    expect(readWritten(typed("A\nB", 4))).toBeNull();
    expect(list(readWritten(typed("A~r~\n~w~B", 7)))).toEqual([[], null, ["~w~"]]);
  });

  it("should be the one that is selected, with those beside it, and none while more than that is", () => {
    expect(list(readWritten(typed("~r~~h~B", 0, 3)))).toEqual([[], "~r~", ["~h~"]]);
    expect(readWritten(typed("~r~~h~B", 0, 6))).toBeNull();
    expect(readWritten(typed("~r~B", 3, 4))).toBeNull();
    expect(readWritten(typed("A\nB", 1, 4))).toBeNull();
  });

  it("should be the one that is being typed, after those before it", () => {
    expect(list(readWritten(typed("~r~~y", 5)))).toEqual([["~r~", "~y"], null, []]);
    expect(list(readWritten(typed("~~w~shop", 1)))).toEqual([["~"], null, ["~w~"]]);
  });

  it("should tell what the game has nothing for, but not while an input method is at it", () => {
    expect(list(readWritten(typed("50% ~off a day", 5)))).toEqual([["~"], null, []]);
    expect(list(readWritten(typed("50% ~off a day", 4)))).toEqual([[], null, ["~ wrong"]]);
    expect(list(readWritten(typed("Caf漢", 4)))).toEqual([["漢 wrong"], null, []]);
    expect(list(readWritten(typed("Caf漢", 4, 4, { composed: [3, 4] })))).toEqual([["漢"], null, []]);
  });
});
