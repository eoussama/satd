import { expect, test } from "@playwright/test";



test.describe("a screen that is painted again as its document changes", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => "harness" in window);
  });

  for (const [seed, count, steps, what] of [
    [1, 12, 220, "a few TextDraws"],
    [2, 60, 160, "a screen of them"],
    [3, 260, 70, "more sprites than there are texture slots"],
  ] as const) {
    test(`holds what one painted afresh does, bit by bit, through ${steps} random changes of ${what}`, async ({ page }, info) => {
      const outcome = await page.evaluate(([one, two, three]) => window.harness.change(one, two, three), [seed, count, steps] as const);

      info.annotations.push({ type: "pixels", description: `${outcome.steps} steps, ${outcome.pixels} pixels and ${outcome.quads} quads held to a screen painted afresh; the last one has ${outcome.software.differing} channels off the software paint by ${outcome.software.most} at most` });

      expect(outcome.steps).toBe(steps);
      expect(outcome.quads).toBeGreaterThan(steps * count);
      expect(outcome.places).toEqual([]);

      // The last picture was painted in all those steps, and is as close to the software paint as any.
      expect(outcome.software.most).toBeLessThanOrEqual(1);
      expect(outcome.software.differing / outcome.software.channels).toBeLessThanOrEqual(1e-4);
    });
  }
});
