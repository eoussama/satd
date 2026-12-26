import type { IKill } from "../../src/index.ts";

import { describe, expect, it } from "vitest";
import { layoutKills } from "../../src/index.ts";
import { toEdges } from "../builders/edges.builder.ts";
import { CLIENT_ROWS } from "../tables/client.table.ts";
import { KILLS_SEEN } from "../tables/picture.table.ts";



/**
 * @description
 * A kill of one player by another
 */
const KILL: IKill = { killer: { text: "First", color: 0xFF0000FF }, victim: { text: "Second", color: 0x00FF00FF } };

describe("the list of kills", () => {
  it.each(CLIENT_ROWS)("should have its five rows where the rules put them on $screen.width by $screen.height", ({ screen, kills }) => {
    const { rows } = layoutKills(screen, Array.from<IKill>({ length: 5 }).fill(KILL));

    expect(rows.map(({ killer, victim, square }) => [killer.top, killer.end, victim.letters[0]?.x, ...toEdges(square)])).toEqual(kills.rows);
  });

  it.each(KILLS_SEEN)("should have its fifth row where the picture of the game at $screen.width by $screen.height has it", ({ screen, killerEnds, square }) => {
    const [row] = layoutKills(screen, [KILL]).rows;

    expect(row?.killer.end).toBe(killerEnds);
    expect(square === undefined || row === undefined ? square : toEdges(row.square)).toEqual(square);
  });

  it("should show the last five kills, and one alone in the fifth row", () => {
    const screen = { width: 1920, height: 1080 };

    expect(layoutKills(screen, Array.from<IKill>({ length: 9 }).fill(KILL)).rows).toHaveLength(5);
    expect(layoutKills(screen, [KILL]).rows.map(row => row.killer.top)).toEqual([324 + 4 * 32]);
    expect(layoutKills(screen, []).rows).toEqual([]);
  });

  it("should have the black square inside the room of the picture of the weapon", () => {
    const [row] = layoutKills({ width: 1920, height: 1080 }, [KILL]).rows;

    expect(row?.icon).toEqual({ left: 1599, top: 447, right: 1634, bottom: 474 });
    expect(row?.square).toEqual({ left: 1604, top: 449, right: 1626, bottom: 473 });
  });
});
