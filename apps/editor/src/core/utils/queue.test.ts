import { describe, expect, it } from "vitest";
import { createQueue } from "./queue.ts";



describe("a queue", () => {
  it("should have no more going on at a time than it may, and begin with what was asked for first", async () => {
    const inQueue = createQueue(2);
    const begun: Array<number> = [];
    let [going, most] = [0, 0];

    const given = await Promise.all([0, 1, 2, 3, 4].map(async index => inQueue(async () => {
      begun.push(index);
      going += 1;
      most = Math.max(most, going);
      await Promise.resolve();
      going -= 1;

      return index * 2;
    })));

    expect([begun, most, given]).toEqual([[0, 1, 2, 3, 4], 2, [0, 2, 4, 6, 8]]);
  });

  it("should go on after something that failed, which whoever asked for it is told", async () => {
    const inQueue = createQueue(1);
    const failing = inQueue(async () => Promise.reject(new Error("No")));
    const next = inQueue(async () => "yes");

    await expect(failing).rejects.toThrow("No");
    await expect(next).resolves.toBe("yes");
  });
});
