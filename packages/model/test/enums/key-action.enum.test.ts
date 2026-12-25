import { describe, expect, it } from "vitest";

import { MAX_TILDE_CODE_LENGTH } from "../../src/consts/limit.const.ts";
import { EKeyAction } from "../../src/enums/key-action.enum.ts";



describe("the actions of a key token", () => {
  it("should be the 56 the game knows", () => {
    expect(Object.keys(EKeyAction)).toHaveLength(56);
    expect(new Set(Object.values(EKeyAction)).size).toBe(56);
  });

  it("should keep each action under its own name, in capitals", () => {
    for (const [key, name] of Object.entries(EKeyAction)) {
      expect(name).toBe(key);
      expect(name).toMatch(/^[A-Z1_]+$/);
    }
  });

  it("should have eight names longer than a pair of tildes can hold, which a TextDraw cannot name", () => {
    const long = Object.values(EKeyAction).filter(name => name.length > MAX_TILDE_CODE_LENGTH);

    expect(long).toHaveLength(8);
    expect(long.map(name => name.length).sort((one, other) => one - other)).toEqual([24, 25, 25, 25, 26, 26, 31, 33]);
  });

  it("should have the actions a script names most", () => {
    expect(EKeyAction.PED_SPRINT).toBe("PED_SPRINT");
    expect(EKeyAction.VEHICLE_ENTER_EXIT).toBe("VEHICLE_ENTER_EXIT");
    expect(EKeyAction.PED_FIREWEAPON).toBe("PED_FIREWEAPON");
    expect(EKeyAction.SNEAK_ABOUT).toBe("SNEAK_ABOUT");
    expect(EKeyAction.CAMERA_CHANGE_VIEW_ALL_SITUATIONS).toBe("CAMERA_CHANGE_VIEW_ALL_SITUATIONS");
  });

  it("should know no action a script could guess at", () => {
    expect(Object.keys(EKeyAction)).not.toContain("JUMP");
    expect(Object.keys(EKeyAction)).not.toContain("PED_WALK");
    expect(Object.keys(EKeyAction)).not.toContain("PED_JUMP");
  });
});
