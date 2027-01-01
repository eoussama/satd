import { expect, test } from "@playwright/test";

import { addTextDraw, property } from "./helpers/document.helper.ts";
import { openEditor, openSettings } from "./helpers/project.helper.ts";



/*
 * Scroll bars that take room beside what scrolls, as they do on Windows and on a Mac with a mouse. The browser of the tests has none
 * unless it is told to, which it can only be as it starts.
 */

test.use({ launchOptions: { ignoreDefaultArgs: ["--hide-scrollbars"] } });

/**
 * @description
 * Tell how much room the scroll bar takes of the part of the properties panel that scrolls, in the page
 */
const TAKEN = "(() => { const part = document.querySelector('[data-area=properties] [data-area-start]'); return part.offsetWidth - part.clientWidth; })()";

test.describe("scroll bars that take room", () => {
  test("lie at the edge of the properties, and move nothing in them as they come", async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page, "Text");
    await page.setViewportSize({ width: 1280, height: 1800 });
    await expect.poll(async () => page.evaluate<number>(TAKEN)).toBe(0);

    const before = await property(page, "Text").boundingBox();

    // Not so low that the bars get lower as well, which moves all that is under them.
    await page.setViewportSize({ width: 1280, height: 600 });
    await expect.poll(async () => page.evaluate<number>(TAKEN)).toBeGreaterThan(0);

    expect(await property(page, "Text").boundingBox()).toEqual(before);
    // The empty room at the edge is 12 pixels wide.
    expect(await page.evaluate<number>(TAKEN)).toBeLessThanOrEqual(12);
  });

  test("leave the properties where they are as the Tab key goes through the fields beside them", async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page, "Text");
    await page.setViewportSize({ width: 1280, height: 480 });
    await expect.poll(async () => page.evaluate<number>(TAKEN)).toBeGreaterThan(0);

    const before = (await property(page, "Text").boundingBox())!.x;

    await property(page, "Text").focus();

    for (let stop = 0; stop < 8; stop++) {
      await page.keyboard.press("Tab");
      await expect.poll(async () => (await property(page, "Text").boundingBox())!.x, `after ${stop + 1} of them`).toBe(before);
    }
  });

  test("cut nothing off the colors of the palettes in the picker of a color", async ({ page }) => {
    await openEditor(page);
    await addTextDraw(page, "Text");
    await page.evaluate(`Array.from({ length: 6 }, (_, index) => window.__SATD__.palette.getState().put("palette" + index, {
      id: "palette" + index, name: "Palette " + index, colors: Array.from({ length: 12 }, (_, color) => ({ id: "c" + color, name: "c" + color, color: 0xF2C14EFF + color * 0x10000 })),
    }))`);
    await page.getByRole("button", { name: "Pick the color", exact: true }).click();

    const palettes = page.locator("[data-slot=palettes]");

    await expect(palettes.getByRole("button", { name: /^c8,/ }).first()).toBeVisible();

    // How much of the part there is before its bar, how much the bar takes, and where the last of the colors in a row ends.
    const [room, taken, end] = await page.evaluate<[number, number, number]>(`(() => {
      const area = document.querySelector("[data-slot=palettes]");
      const ends = Array.from(area.querySelectorAll("[role=toolbar] button"), button => button.getBoundingClientRect().right);

      return [area.clientWidth, area.offsetWidth - area.clientWidth, Math.max(...ends) - area.getBoundingClientRect().left];
    })()`);

    expect(taken).toBeGreaterThan(0);
    expect(end).toBeLessThanOrEqual(room);
  });

  test("are thin and slate wherever something scrolls", async ({ page }) => {
    await openEditor(page);
    await openSettings(page, "Shortcuts");

    const looks = await page.evaluate<Array<string>>(`Array.from(document.querySelectorAll("*"))
      .filter(element => element.offsetWidth - element.clientWidth > 4 && /auto|scroll/.test(getComputedStyle(element).overflowY))
      .map(element => getComputedStyle(element).scrollbarWidth + ", " + getComputedStyle(element).scrollbarColor)`);

    expect(new Set(looks)).toEqual(new Set(["thin, rgb(98, 111, 150) rgba(0, 0, 0, 0)"]));
  });
});
