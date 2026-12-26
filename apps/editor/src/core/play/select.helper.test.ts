import { describe, expect, it } from "vitest";

import { writeSelectCall } from "./select.helper.ts";



describe("the line that starts the selection", () => {
  it("should have the color as a script writes one, alpha included", () => {
    expect(writeSelectCall(0xFFD166FF)).toBe("SelectTextDraw(playerid, 0xFFD166FF);");
    expect(writeSelectCall(0x00000080)).toBe("SelectTextDraw(playerid, 0x00000080);");
  });
});
