import type { IMeasurement } from "../browser/harness.type.ts";

import { expect, test } from "@playwright/test";



/**
 * @description
 * Say how long the renderer took, part by part. A browser that is driven by tests draws with software in place
 * of a graphics card, so the times that wait for the drawing are the slowest the renderer gets, not what a player's
 * machine shows.
 *
 * @param measurement - What timing the renderer gave
 * @returns The times, in milliseconds
 */
function report(measurement: IMeasurement): string {
  return [
    `${measurement.commands} commands at 1920 by 1080: ${measurement.quads} quads in ${measurement.drawCalls} draw calls`,
    `written into buffers in ${measurement.encodeTime.toFixed(1)} ms, handed to the graphics card in ${measurement.paintTime.toFixed(1)} ms, drawn in ${measurement.finishTime.toFixed(1)} ms`,
    `painted again after one command changed in ${measurement.changeTime.toFixed(1)} ms, drawn in ${measurement.changeFinishTime.toFixed(1)} ms`,
    `the software paint takes ${measurement.softwareTime.toFixed(1)} ms`,
    ...measurement.views.map(view => `shown at ${view.zoom * 100}% in ${view.time.toFixed(1)} ms, in 1 draw call`),
  ].join("\n");
}

test.describe("the speed of the renderer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => "harness" in window);
  });

  for (const commands of [100_000, 200_000]) {
    test(`repaints a screen of 1920 by 1080 from ${commands} commands in a draw call for every block of them, and shows it in one more`, async ({ page }, info) => {
      const measurement = await page.evaluate(count => window.harness.measure(count), commands);

      info.annotations.push({ type: "time", description: report(measurement) });

      // Nearly every command lands on the screen, and they read from six textures between them: a block of 2048 takes one draw call.
      expect(measurement.quads).toBeGreaterThan(commands * 0.95);
      expect(measurement.drawCalls).toBe(Math.round(commands / 2048));
      expect(measurement.views.map(view => view.zoom)).toEqual([0.25, 1, 4]);
    });
  }
});
