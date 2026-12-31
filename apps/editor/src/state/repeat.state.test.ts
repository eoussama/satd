import type { IGrid, IRepeated } from "../core/types/repeat.type.ts";

import { EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { NO_GRID } from "../core/consts/repeat.const.ts";
import { useRepeatStore } from "./repeat.state.ts";



const GRID: IGrid = { columns: 3, rows: 2, gap: { x: 10, y: 5 } };

const REPEATED: IRepeated = {
  ids: ["slot"],
  selection: ["slot"],
  groups: [],
  position: { x: 20, y: 30 },
  start: { x: 20, y: 30 },
  size: { x: 40, y: 20 },
  unit: { x: 3, y: 2 },
  own: { [EScope.GLOBAL]: 1, [EScope.PLAYER]: 0 },
  total: { [EScope.GLOBAL]: 1, [EScope.PLAYER]: 0 },
};

describe("the store of the grid", () => {
  it("should start with nothing being repeated, and no numbers used", () => {
    expect(useRepeatStore.getState()).toMatchObject({ repeated: null, asked: NO_GRID, shown: NO_GRID, used: null });
  });

  it("should tell what is asked for from what the document has, until it has that", () => {
    const { ask, show, start } = useRepeatStore.getState();
    const more = { ...GRID, rows: 4 };

    start(REPEATED, GRID);
    expect(useRepeatStore.getState()).toMatchObject({ repeated: REPEATED, asked: GRID, shown: NO_GRID });

    show();
    ask(more);
    expect(useRepeatStore.getState()).toMatchObject({ asked: more, shown: GRID });
  });

  it("should remember the numbers of the grid the document had once it is kept, and none of one that was given up", () => {
    const { ask, end, show, start } = useRepeatStore.getState();

    start(REPEATED, GRID);
    show();
    ask({ ...GRID, rows: 4000 });
    end(true);
    expect(useRepeatStore.getState()).toMatchObject({ repeated: null, asked: NO_GRID, shown: NO_GRID, used: GRID });

    start(REPEATED, { ...GRID, columns: 7 });
    show();
    end(false);
    expect(useRepeatStore.getState().used).toBe(GRID);
  });
});
