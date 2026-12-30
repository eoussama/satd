import { describe, expect, it } from "vitest";

import { FIST_ICON, layoutWeapon } from "../../src/index.ts";
import { getGap, toEdges } from "../builders/edges.builder.ts";
import { GAME_ROWS } from "../tables/game.table.ts";



describe("the weapon in hand", () => {
  it.each(GAME_ROWS)("should have its picture and its ammunition where the rules put them on $screen.width by $screen.height", (row) => {
    const { icon, ammunition } = layoutWeapon(row.screen, { icon: "m4:m4icon", ammunition: { spare: 150, clip: 50 } });

    expect(getGap(toEdges(icon), row.weapon)).toBeLessThan(0.001);
    expect([ammunition?.anchor.x, ammunition?.anchor.y]).toEqual(row.ammunition);
    expect(ammunition?.textdraw.text).toBe("150-50");
  });

  it("should show no ammunition for bare hands", () => {
    expect(layoutWeapon({ width: 1920, height: 1080 }, { icon: FIST_ICON, ammunition: null }).ammunition).toBeNull();
  });
});
