import type { IPaintOutcome } from "../browser/harness.type.ts";

import { expect, test } from "@playwright/test";

import { EXACT_SCENES, HALFWAY_SCENES, TEXTURED_SCENES } from "../browser/names.ts";



/**
 * @description
 * The most channels of a scene that reads textures may come out one level off, as a share of all its channels.
 * A graphics card weighs and blends in floats of 32 bits where the software paint has doubles, so a channel
 * whose exact value lies within a ten-thousandth of a level of halfway between two levels can land on either.
 */
const SHARE_OFF = 1e-4;

/**
 * @description
 * Say how the renderer and the software paint compare on a scene, with the count of what differs and where
 *
 * @param outcome - What painting the scene both ways gave
 * @returns The count of differing channels and pixels, the most any differs by, and the first places
 */
function report(outcome: IPaintOutcome): string {
  const places = outcome.places.map(place => `(${place.x}, ${place.y}) software ${place.software.join(" ")} renderer ${place.renderer.join(" ")}`);

  return [
    `${outcome.differing} of ${outcome.channels} channels differ, in ${outcome.pixels} pixels, by ${outcome.most} at most`,
    `${outcome.commands} commands, ${outcome.quads} quads, ${outcome.drawCalls} draw calls, ${outcome.skipped} skipped, ${outcome.painted} pixels painted`,
    `renderer ${outcome.rendererTime.toFixed(1)} ms, software paint ${outcome.softwareTime.toFixed(1)} ms`,
    ...places,
  ].join("\n");
}

test.describe("a screen painted by the renderer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => "harness" in window);
  });

  for (const name of EXACT_SCENES) {
    test(`equals the software paint in every pixel of the scene ${name}, where nothing is weighed between texels`, async ({ page }, info) => {
      const outcome = await page.evaluate(scene => window.harness.paint(scene), name);

      info.annotations.push({ type: "pixels", description: report(outcome) });

      expect(outcome.painted, "the scene paints something").toBeGreaterThan(0);
      expect(outcome.isSkippingSame, "the same commands are skipped").toBe(true);
      expect(outcome.differing, report(outcome)).toBe(0);
    });
  }

  for (const name of TEXTURED_SCENES) {
    test(`stays within one level of the software paint in the scene ${name}, which reads textures`, async ({ page }, info) => {
      const outcome = await page.evaluate(scene => window.harness.paint(scene), name);

      info.annotations.push({ type: "pixels", description: report(outcome) });

      expect(outcome.painted, "the scene paints something").toBeGreaterThan(0);
      expect(outcome.isSkippingSame, "the same commands are skipped").toBe(true);
      expect(outcome.most, report(outcome)).toBeLessThanOrEqual(1);
      expect(outcome.differing / outcome.channels, report(outcome)).toBeLessThanOrEqual(SHARE_OFF);
    });
  }

  for (const name of HALFWAY_SCENES) {
    test(`stays within one level of the software paint in the scene ${name}, which lands on halves`, async ({ page }, info) => {
      const outcome = await page.evaluate(scene => window.harness.paint(scene), name);

      info.annotations.push({ type: "pixels", description: report(outcome) });

      expect(outcome.painted, "the scene paints something").toBeGreaterThan(0);
      expect(outcome.most, report(outcome)).toBeLessThanOrEqual(1);
    });
  }
});
