import type { Locator, Page } from "@playwright/test";
import type { IRect } from "@satd/viewport";

import { expect, test } from "@playwright/test";

import { readSelection, readTextDraws, setTextDraws, tool } from "./helpers/document.helper.ts";
import { activeRow, command } from "./helpers/menu.helper.ts";
import { closeSettings, openEditor, openSettings, shortcut, waitUntilSaved } from "./helpers/project.helper.ts";
import { beginEmpty } from "./helpers/start.helper.ts";
import { goToStep, NEVER_VISITED, setupDialog, visitFirst } from "./helpers/visit.helper.ts";



/**
 * @description
 * What each card is called
 */
const TITLES = ["Put something on the screen", "Change what is selected", "See what goes with it", "Try it, then take it along", "Find anything"] as const;

/**
 * @description
 * Find the card of the tour, whichever step it is at
 *
 * @param page - The page the editor is on
 * @returns The card
 */
function card(page: Page): Locator {
  return page.locator("[data-area=tour]");
}

/**
 * @description
 * Go through the setup of a first use and begin a project on the start page after it, which the tour follows, and on to one of its steps
 *
 * @param page - The page to open the editor on, of a test that starts with NEVER_VISITED
 * @param step - Which step, counted from 1, the first unless given
 * @returns A promise that settles with the card
 */
async function openTour(page: Page, step: number = 1): Promise<Locator> {
  const setup = await visitFirst(page);

  await goToStep(page, "Assets");
  await setup.getByRole("button", { name: "Later" }).click();
  await beginEmpty(page);
  await expect(card(page)).toBeVisible();

  for (let at = 1; at < step; at++) {
    await card(page).getByRole("button", { name: "Next" }).click();
  }

  await expect(card(page).getByRole("heading")).toHaveText(TITLES[step - 1]!);

  return card(page);
}

/**
 * @description
 * Find the rectangle around some parts of the editor
 *
 * @param parts - The parts
 * @returns The rectangle, in CSS pixels of the window
 */
async function around(...parts: ReadonlyArray<Locator>): Promise<IRect> {
  const boxes = await Promise.all(parts.map(async part => (await part.boundingBox())!));
  const [x, y] = [Math.min(...boxes.map(box => box.x)), Math.min(...boxes.map(box => box.y))];

  return { x, y, width: Math.max(...boxes.map(box => box.x + box.width)) - x, height: Math.max(...boxes.map(box => box.y + box.height)) - y };
}

/**
 * @description
 * Expect the frame to be around some parts of the editor, and nothing else
 *
 * @param page - The page the editor is on
 * @param parts - The parts
 * @returns A promise that settles once it is
 */
async function expectFramed(page: Page, ...parts: ReadonlyArray<Locator>): Promise<void> {
  await expect.poll(async () => {
    const [frame, rect] = await Promise.all([around(page.locator("[data-slot=tour-frame]")), around(...parts)]);

    return Math.max(...(["x", "y", "width", "height"] as const).map(side => Math.abs(frame[side] - rect[side])));
  }).toBeLessThan(1);
}

/**
 * @description
 * Read what the tour is to leave as it is: the settings, and what there is of projects
 *
 * @param page - The page the editor is on
 * @returns All of it as a text
 */
async function readRest(page: Page): Promise<string> {
  return page.evaluate(`JSON.stringify([
    window.__SATD__.settings.getState().settings,
    window.__SATD__.document.getState().history,
    window.__SATD__.project.getState().projects.length,
    window.__SATD__.tabs.getState().tabs.length,
  ])`);
}

test.describe("the tour", () => {
  test.use({ storageState: NEVER_VISITED });

  test("follows the setup of a first use, points at the parts of the editor one after the other, and changes nothing", async ({ page }) => {
    const step = await openTour(page);
    const before = await readRest(page);
    const banner = page.getByRole("banner");
    const targets: ReadonlyArray<ReadonlyArray<Locator>> = [
      (["Text", "Box", "Sprite", "Model", "Prefab"] as const).map(name => tool(page, name)),
      [page.getByRole("complementary", { name: "Properties" }), page.getByRole("complementary", { name: "Layers" })],
      [page.getByRole("button", { name: "HUD", exact: true }), page.getByRole("button", { name: "Code", exact: true })],
      [banner.getByRole("button", { name: "Preview" }), banner.getByRole("button", { name: "Export" })],
      [banner.getByRole("button", { name: /^Search/ })],
    ];

    for (const [index, parts] of targets.entries()) {
      await expect(step.getByRole("heading")).toHaveText(TITLES[index]!);
      await expect(step).toContainText(`${index + 1} of 5`);
      await expect(step.getByRole("button", { name: index === 4 ? "Done" : "Next" })).toBeFocused();
      await expectFramed(page, ...parts);
      await page.keyboard.press("Enter");
    }

    await expect(step).toHaveCount(0);
    await expect(page.locator("[data-slot=tour-frame]")).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    expect(await readRest(page)).toBe(before);

    // It is over, and a reload does not bring it back.
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("does not come for whoever skips the setup, at any of its steps, and ends with a reload", async ({ page, context }) => {
    const setup = await visitFirst(page);

    await setup.getByRole("button", { name: "Skip" }).click();
    await expect(setup).toHaveCount(0);
    await beginEmpty(page);
    await expect(card(page)).toHaveCount(0);

    await page.evaluate("localStorage.clear(); sessionStorage.setItem('satd.setup', 'true')");
    await page.reload();
    await goToStep(page, "Assets");
    await page.keyboard.press("Escape");
    await expect(setup).toHaveCount(0);
    await expect(card(page)).toHaveCount(0);

    await context.clearCookies();
    await page.evaluate("sessionStorage.setItem('satd.setup', 'true')");
    await page.reload();
    await goToStep(page, "Assets");
    await setup.getByRole("button", { name: "Later" }).click();
    await beginEmpty(page);
    await expect(card(page)).toBeVisible();
    await page.reload();
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
    await expect(card(page)).toHaveCount(0);
  });

  test("goes back, and is left with Skip or with Escape in the card", async ({ page }) => {
    const step = await openTour(page, 3);

    await step.getByRole("button", { name: "Back" }).click();
    await expect(step.getByRole("heading")).toHaveText(TITLES[1]);
    await step.getByRole("button", { name: "Back" }).click();
    await expect(step.getByRole("heading")).toHaveText(TITLES[0]);
    await expect(step.getByRole("button", { name: "Back" })).toHaveCount(0);
    await expect(step.getByRole("button", { name: "Next" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(step).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  test("lets what a card says be done at once, and Escape do on the canvas what it does there", async ({ page }) => {
    const step = await openTour(page);
    const canvas = page.getByRole("application", { name: "Canvas" });
    const { x, y, width, height } = (await canvas.boundingBox())!;

    // While the focus is in the card a letter is no shortcut.
    await page.keyboard.press("b");
    await expect(page.locator("[data-slot=tool-status]")).toHaveCount(0);

    await tool(page, "Box").click();
    await page.mouse.move(x + width / 2 - 60, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width / 2 + 60, y + height / 2 + 60, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => (await readTextDraws(page)).length).toBe(1);
    await expect(step).toBeVisible();

    // A picker over it takes the first Escape, and the canvas the next one, which lets go of the box.
    await page.getByRole("button", { name: "Pick the box color" }).click();
    await expect(page.getByRole("dialog", { name: "Box color" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Box color" })).toHaveCount(0);
    expect(await readSelection(page)).toHaveLength(1);
    await canvas.focus();
    // A key that comes in the very moment a picker went is still taken for one of that.
    await expect(async () => {
      await page.keyboard.press("Escape");
      expect(await readSelection(page)).toHaveLength(0);
    }).toPass();
    await expect(step).toBeVisible();
    await expect(step.getByRole("heading")).toHaveText(TITLES[0]);
  });

  test("points at the button of the side panel while that is closed, and follows the panel as it is opened and made wider", async ({ page }) => {
    const step = await openTour(page);
    const toggle = page.getByRole("button", { name: "Toggle side panel" });
    const panel = page.locator("[data-panel=side]");

    await toggle.click();
    await step.getByRole("button", { name: "Next" }).click();
    await expect(step).toContainText("Its text, its place and its colors are in the panel this button shows, with the layers under them.");
    await expectFramed(page, toggle);

    await toggle.click();
    await expect(step).toContainText("Its text, its place and its colors are in this panel. The layers are under them.");
    await expectFramed(page, page.locator("[data-slot=halves]"));

    const { x, y } = (await panel.boundingBox())!;

    await page.mouse.move(x, y + 300);
    await page.mouse.down();
    await page.mouse.move(x - 80, y + 300, { steps: 4 });
    await page.mouse.up();
    expect((await panel.boundingBox())!.x).toBeLessThan(x - 60);
    await expectFramed(page, page.locator("[data-slot=halves]"));

    await page.setViewportSize({ width: 1100, height: 640 });
    await expectFramed(page, page.locator("[data-slot=halves]"));

    // The card is beside it, and not over it.
    expect((await step.boundingBox())!.x + (await step.boundingBox())!.width).toBeLessThanOrEqual((await panel.boundingBox())!.x);
  });

  test("is out of the way of the preview, the settings and a menu, and is there after them at the step it was", async ({ page }) => {
    const step = await openTour(page, 4);

    await page.getByRole("banner").getByRole("button", { name: "Preview" }).click();
    await expect(page.getByRole("dialog", { name: "Preview" })).toBeVisible();
    await expect(step).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(step.getByRole("heading")).toHaveText(TITLES[3]);
    // The focus goes back to what had it, and not to the card.
    await expect(page.getByRole("banner").getByRole("button", { name: "Preview" })).toBeFocused();

    await page.getByRole("banner").getByRole("button", { name: "Settings" }).click();
    await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
    await expect(step).toHaveCount(0);
    await closeSettings(page);
    await expect(step.getByRole("heading")).toHaveText(TITLES[3]);

    // A menu lies over the card.
    await page.getByRole("banner").getByRole("button", { name: "Export" }).click();
    await page.getByRole("menuitem", { name: "Export to Pawn…" }).click();
    await expect(page.getByRole("dialog", { name: "Export to Pawn" })).toBeVisible();
    await expect(step).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(step).toBeVisible();

    // Whoever opens the command menu from the card is back in it after.
    await step.getByRole("button", { name: "Next" }).focus();
    await page.keyboard.press("ControlOrMeta+k");
    await expect(step).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(step.getByRole("button", { name: "Next" })).toBeFocused();

    // So is whoever runs something from there that lies over the editor.
    await command(page, "preferences", /^Settings/);
    await expect(page.getByRole("dialog", { name: "Settings" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(step.getByRole("button", { name: "Next" })).toBeFocused();

    // The setup is no visit in between: the tour is over with it.
    await command(page, "wizard", /^Set up SATD again/);
    await expect(setupDialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(setupDialog(page)).toHaveCount(0);
    await expect(step).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
  });

  for (const [width, height] of [[390, 844], [844, 390], [320, 256]] as const) {
    test(`has something to point at in every step in a window of ${width} by ${height}, in view beside its card`, async ({ page }) => {
      await page.setViewportSize({ width, height });

      const step = await openTour(page);

      for (const title of TITLES) {
        await expect(step.getByRole("heading")).toHaveText(title);

        for (const part of [step, page.locator("[data-slot=tour-frame]")]) {
          const box = (await part.boundingBox())!;

          expect([box.x >= 0, box.y >= 0, box.x + box.width <= width, box.y + box.height <= height, box.width >= 20, box.height >= 20], title).toEqual([true, true, true, true, true, true]);
        }

        if (title === TITLES[3]) {
          await expect(page.getByRole("banner").getByRole("button", { name: "Export" })).toBeInViewport({ ratio: 1 });
          await expect(page.getByRole("banner").getByRole("button", { name: "Preview" })).toBeInViewport({ ratio: 1 });
        }

        await page.keyboard.press("Enter");
      }

      await expect(step).toHaveCount(0);
    });
  }
});

test.describe("the tour, for whoever was here before", () => {
  test.beforeEach(async ({ page }) => openEditor(page));

  test("does not come by itself, and is started from the settings and from the command menu", async ({ page }) => {
    await expect(card(page)).toHaveCount(0);

    const settings = await openSettings(page, "Editor");

    await settings.getByRole("button", { name: "Start the tour" }).click();
    await expect(settings).toHaveCount(0);
    await expect(card(page).getByRole("heading")).toHaveText(TITLES[0]);
    await expect(card(page).getByRole("button", { name: "Next" })).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(card(page).getByRole("heading")).toHaveText(TITLES[2]);

    // Started while it is under way it begins anew.
    await command(page, "introduction", /^Take the tour/);
    await expect(card(page).getByRole("heading")).toHaveText(TITLES[0]);
    await expect(card(page).getByRole("button", { name: "Next" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(card(page)).toHaveCount(0);

    await command(page, "take the tour", /^Take the tour/);
    await expect(card(page).getByRole("button", { name: "Next" })).toBeFocused();
  });

  test("shows the shortcut of the command menu as the user has it", async ({ page }) => {
    await page.evaluate("window.__SATD__.settings.getState().setShortcuts({ 'file.command-menu': [{ mod: true, alt: false, shift: true, key: 'u' }] })");
    await page.keyboard.press("ControlOrMeta+Shift+u");
    await page.keyboard.type("take the tour");
    await expect(activeRow(page)).toHaveAccessibleName(/^Take the tour/);
    await page.keyboard.press("Enter");

    for (let step = 1; step < 5; step++) {
      await card(page).getByRole("button", { name: "Next" }).click();
    }

    await expect(card(page)).toContainText(`${shortcut("Ctrl+Shift+U", "⇧⌘U")} opens it from anywhere.`);
  });

  test("goes on among a thousand TextDraws, with the project left as it is", async ({ page }) => {
    await setTextDraws(page, Array.from({ length: 1000 }, (_, index) => ({ id: `T${index}`, name: `T${index}`, text: "Hi", position: { x: index % 40 * 16, y: Math.floor(index / 40) * 17 } })));
    await waitUntilSaved(page);
    await command(page, "take the tour", /^Take the tour/);

    const before = await readRest(page);

    for (const title of TITLES) {
      await expect(card(page).getByRole("heading")).toHaveText(title);
      await page.keyboard.press("Enter");
    }

    await expect(card(page)).toHaveCount(0);
    expect(await readRest(page)).toBe(before);
  });
});
