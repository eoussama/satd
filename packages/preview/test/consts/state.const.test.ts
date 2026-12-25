import { describe, expect, it } from "vitest";

import { CLIENT_LIGHT, DEFAULT_GAME_STATE, ENTITY_ALPHA_REFERENCE, OBJECT_ALPHA_REFERENCE } from "../../src/consts/state.const.ts";



describe("the state a preview is drawn in", () => {
  it("should have the client's white ambient light", () => {
    expect(CLIENT_LIGHT).toEqual({ red: 1, green: 1, blue: 1 });
  });

  it("should test the alpha of an object against 0, and that of a vehicle or a skin against 1", () => {
    expect(OBJECT_ALPHA_REFERENCE).toBe(0);
    expect(ENTITY_ALPHA_REFERENCE).toBe(1);
  });

  it("should leave the game's own lights off and a vehicle clean when no state is given", () => {
    expect(DEFAULT_GAME_STATE).toEqual({ ambient: { red: 0, green: 0, blue: 0 }, sun: null, dirt: 0 });
  });
});
