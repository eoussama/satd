import { describe, expect, it, vi } from "vitest";

import { ENGINE_PART, GUIDE_PART, WRITER_PART } from "../consts/part.const.ts";
import { readyCopies } from "./ready.helper.ts";



describe("what makes the texts that can be copied", () => {
  it("should be there soon after something that offers to copy them opens", async () => {
    readyCopies();

    await vi.waitFor(() => expect([WRITER_PART, ENGINE_PART, GUIDE_PART].map(part => part.get() !== null)).toEqual([true, true, true]), { timeout: 15_000 });
  }, 20_000);
});
