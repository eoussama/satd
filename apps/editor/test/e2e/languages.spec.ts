import type { Page } from "@playwright/test";
import type { TLanguage } from "@satd/language";

import { expect, test } from "@playwright/test";
import { LANGUAGES } from "@satd/language";

import { findFaults } from "./helpers/access.helper.ts";
import { openPawn } from "./helpers/code.helper.ts";
import { addTextDraw, layer } from "./helpers/document.helper.ts";
import { readText } from "./helpers/language.helper.ts";
import { openEditor, openSettings } from "./helpers/project.helper.ts";
import { NEVER_VISITED, visitFirst } from "./helpers/visit.helper.ts";



/**
 * @description
 * Give the editor another language in its settings, which are open
 *
 * @param page - The page the editor is on
 * @param from - What the language is called that it has
 * @param to - What the other one is called in itself
 * @param language - The other one
 * @returns A promise that settles once the editor is open in it
 */
async function change(page: Page, from: string, to: string, language: TLanguage): Promise<void> {
  await page.getByRole("dialog").getByRole("combobox").filter({ hasText: from }).click();
  await page.getByRole("option", { name: to }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", language);
}

test.describe("a browser the editor was never in", () => {
  test.use({ storageState: NEVER_VISITED, locale: "fr-CA" });

  test("should have it in the language the browser asks for", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.getByRole("dialog", { name: await readText("fr", "setup.setUpSatd") })).toBeVisible();
  });
});

test.describe("a browser that asks for a language the editor does not speak", () => {
  test.use({ storageState: NEVER_VISITED, locale: "fi-FI" });

  test("should have it in English", async ({ page }) => {
    await visitFirst(page);

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  });
});

test("should be changed in the settings, which stay open, and leave the project as it is", async ({ page }) => {
  await openEditor(page);
  await addTextDraw(page, "Text");
  await openSettings(page, "Editor");
  await change(page, "English", "Deutsch", "de");

  await expect(page.getByRole("dialog").getByRole("heading", { name: await readText("de", "settings.editorSettings.appearance") })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: await readText("de", "layout.exportMenu.export") }).first()).toBeVisible();
  await expect(layer(page, "TextDraw1")).toBeVisible();

  // It is kept for the next time.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
});

test("should run from the right in Arabic, but for the canvas and the code", async ({ page }) => {
  await openEditor(page);
  await addTextDraw(page, "Text");
  await openPawn(page);

  await openSettings(page, "Editor");
  await change(page, "English", "العربية", "ar");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  const panel = await page.locator("[data-panel=side]").boundingBox();
  const tools = await page.getByRole("toolbar").first().boundingBox();

  expect(panel?.x).toBe(0);
  expect(tools!.x).toBeGreaterThan(panel!.x + panel!.width);
  await expect(page.locator("[data-slot=canvas]")).toHaveCSS("direction", "ltr");
  await expect(page.locator("[data-slot=script-field]")).toHaveCSS("direction", "ltr");

  // The page is no wider than the window.
  expect(await page.locator("html").evaluate(({ scrollWidth, clientWidth }) => scrollWidth - clientWidth)).toBe(0);

  // The edge of the panel follows the pointer to the right, and the arrow that points there.
  const edge = page.locator("[data-panel=side]").locator("[role=separator][aria-orientation=vertical]");
  const width = async (): Promise<number> => (await page.locator("[data-panel=side]").boundingBox())?.width ?? 0;
  const first = await width();

  await edge.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(width).toBeGreaterThan(first);

  const before = await width();
  const at = await edge.boundingBox();

  await page.mouse.move(at!.x + at!.width / 2, at!.y + 200);
  await page.mouse.down();
  await page.mouse.move(at!.x + at!.width / 2 + 40, at!.y + 200, { steps: 4 });
  await page.mouse.up();
  await expect.poll(width).toBeCloseTo(before + 40, 0);

  // The knob of a switch in the command menu stays in it, on or off.
  await page.keyboard.press("Control+k");
  await page.keyboard.type("المساطر");

  const mark = page.locator("[data-slot=menu-switch]").first();

  await expect(mark).toBeVisible();

  const outside = await mark.evaluate((track) => {
    const [around, knob] = [track.getBoundingClientRect(), track.firstElementChild!.getBoundingClientRect()];

    return Math.max(around.left - knob.left, knob.right - around.right);
  });

  expect(outside).toBeLessThanOrEqual(0);
});

for (const { id, name, direction } of LANGUAGES) {
  test(`should open in ${name}, with nothing that fails`, async ({ page }) => {
    const failures: Array<string> = [];

    // What fades in is read as it stays.
    await page.emulateMedia({ reducedMotion: "reduce" });
    page.on("pageerror", error => failures.push(error.message));
    await openEditor(page);
    await page.evaluate((language) => {
      const kept = JSON.parse(localStorage.getItem("satd.settings") ?? "{}") as { editor?: object };

      localStorage.setItem("satd.settings", JSON.stringify({ ...kept, editor: { ...kept.editor, language } }));
    }, id);
    await page.reload();

    await expect(page.locator("html")).toHaveAttribute("lang", id);
    await expect(page.locator("html")).toHaveAttribute("dir", direction);
    await expect(page.getByRole("button", { name: await readText(id, "layout.exportMenu.export") }).first()).toBeVisible();
    await expect(page.getByRole("toolbar").first()).toBeVisible();

    // What a button shows is in what it is called, in each language: whoever asks for it by voice says what they see.
    await page.keyboard.press("t");
    await page.locator("[data-slot=canvas]").click({ position: { x: 200, y: 200 } });
    await page.keyboard.press("Escape");
    expect.soft(await findFaults(page), "the editor").toEqual([]);

    await page.keyboard.press("Control+e");
    await expect(page.getByRole("dialog")).toBeVisible();
    expect.soft(await findFaults(page), "the export").toEqual([]);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();

    await page.getByRole("banner").getByRole("button").last().click();

    for (const section of await page.getByRole("dialog").getByRole("tab").all()) {
      await section.click();
      expect.soft(await findFaults(page), await section.textContent() ?? "").toEqual([]);
    }

    expect(failures).toEqual([]);
  });
}
