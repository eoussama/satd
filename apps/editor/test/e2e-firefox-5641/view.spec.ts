import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { addTextDraw } from "./helpers/document.helper.ts";
import { readPixels } from "./helpers/pixels.helper.ts";
import { readCamera, readScreen, readStage, toWindow, toWorld } from "./helpers/stores.helper.ts";



// What the rulers cover of the stage and what a fit leaves free around the screen, in CSS pixels: RULER_SIZE and FIT_PADDING.
const RULER = 20;
const PADDING = 32;

/**
 * @description
 * Read how opaque one pixel of the overlay is
 *
 * @param page - The page the editor is on
 * @param x - Its distance from the left of the stage
 * @param y - Its distance from the top of the stage
 * @returns Its alpha, from 0 for clear to 255 for opaque
 */
async function readOverlay(page: Page, x: number, y: number): Promise<number> {
  const [, , , alpha = 0] = await readPixels(page, "overlay", { x, y, width: 1, height: 1 });

  return alpha;
}

/**
 * @description
 * Read what the view options are, as the view store has them
 *
 * @param page - The page the editor is on
 * @returns The view options
 */
async function readOptions(page: Page): Promise<{ grid: boolean; rulers: boolean; snapping: boolean; gridSize: number }> {
  return page.evaluate("window.__SATD__.view.getState().options");
}

test.describe("the view", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();
  });

  test.describe("the rulers", () => {
    test("are drawn along the top and the left of the stage until they are hidden, with Shift+R or from the view menu", async ({ page }) => {
      const stage = await readStage(page);

      expect(await readOverlay(page, 5, 5)).toBe(255);
      expect(await readOverlay(page, stage.width - 5, RULER - 5)).toBe(255);
      expect(await readOverlay(page, RULER - 5, stage.height - 5)).toBe(255);
      expect(await readOverlay(page, RULER + 5, RULER + 5)).toBe(0);

      await page.keyboard.press("Shift+R");

      expect(await readOverlay(page, 5, 5)).toBe(0);
      expect(await readOverlay(page, stage.width - 5, RULER - 5)).toBe(0);

      await page.getByRole("button", { name: "View", exact: true }).click();

      await expect(page.getByRole("menuitemcheckbox", { name: /Rulers/ })).toHaveAttribute("aria-checked", "false");

      await page.getByRole("menuitemcheckbox", { name: /Rulers/ }).click();

      await expect(page.getByRole("menuitemcheckbox", { name: /Rulers/ })).toHaveAttribute("aria-checked", "true");
      expect(await readOverlay(page, 5, 5)).toBe(255);
    });

    test("leave the camera alone as they come and go", async ({ page }) => {
      const before = await readCamera(page);

      await page.keyboard.press("Shift+R");

      expect((await readOptions(page)).rulers).toBe(false);
      expect(await readCamera(page)).toEqual(before);
    });

    test("mark where the pointer is, in the color of the words, since the violet is for what is on and selected", async ({ page }) => {
      const stage = await readStage(page);

      await page.mouse.move(stage.x + 400, stage.y + 300);

      const [red, green, blue, alpha] = await readPixels(page, "overlay", { x: 400, y: 5, width: 1, height: 1 });
      const [, , , beside] = await readPixels(page, "overlay", { x: 5, y: 300, width: 1, height: 1 });

      expect([red, green, blue, alpha]).toEqual([0xE8, 0xEB, 0xF5, 255]);
      expect(beside).toBe(255);
    });
  });

  test.describe("the grid", () => {
    test("is drawn over the game's screen once it is shown, with its shortcut or from the view menu, on the lines of the canvas", async ({ page }) => {
      const stage = await readStage(page);

      // 100 units are 300 pixels of a screen 1920 wide: a major line of a grid of 10 units, as far out as the whole screen is looked at from.
      const line = await toWindow(page, { x: 300, y: 540 });
      const x = Math.round(line.x - stage.x);
      const y = Math.round(line.y - stage.y);

      expect(await readOverlay(page, x, y)).toBe(0);

      await page.keyboard.press("ControlOrMeta+'");

      expect((await readOptions(page)).grid).toBe(true);
      expect(await readOverlay(page, x, y)).toBeGreaterThan(0);
      expect(await readOverlay(page, x + 3, y + 3)).toBe(0);

      await page.getByRole("button", { name: "View", exact: true }).click();
      await page.getByRole("menuitemcheckbox", { name: /Grid/ }).click();

      await expect(page.getByRole("menuitemcheckbox", { name: /Grid/ })).toHaveAttribute("aria-checked", "false");
      expect(await readOverlay(page, x, y)).toBe(0);
    });

    test("stays within the game's screen", async ({ page }) => {
      const stage = await readStage(page);
      const corner = await toWindow(page, { x: 0, y: 0 });

      await page.keyboard.press("ControlOrMeta+'");

      const outside = await readPixels(page, "overlay", { x: RULER + 2, y: Math.round(corner.y - stage.y) + 40, width: PADDING - 4, height: 1 });

      expect(outside.every(value => value === 0)).toBe(true);
    });

    test("takes the size picked for it in the view menu", async ({ page }) => {
      const stage = await readStage(page);

      // 64 units are 192 pixels of the screen: a line of a grid of 32 units, and none of a grid of 10.
      const line = await toWindow(page, { x: 192, y: 540 });
      const x = Math.round(line.x - stage.x);
      const y = Math.round(line.y - stage.y) + 2;

      await page.keyboard.press("ControlOrMeta+'");

      expect(await readOverlay(page, x, y)).toBe(0);

      await page.getByRole("button", { name: "View", exact: true }).click();
      await page.getByRole("menuitem", { name: "Grid size" }).click();

      await expect(page.getByRole("menuitemradio", { name: "10 units" })).toHaveAttribute("aria-checked", "true");

      await page.getByRole("menuitemradio", { name: "32 units" }).click();

      // Picking a size closes the menu of the sizes and the view menu it opened from.
      await expect(page.getByRole("menu")).toHaveCount(0);
      expect((await readOptions(page)).gridSize).toBe(32);
      expect(await readOverlay(page, x, y)).toBeGreaterThan(0);
    });
  });

  test.describe("snapping", () => {
    test("is turned off and on from the view menu, where its item says which it is", async ({ page }) => {
      await page.getByRole("button", { name: "View", exact: true }).click();

      const item = page.getByRole("menuitemcheckbox", { name: /Snapping/ });

      await expect(item).toHaveAttribute("aria-checked", "true");

      await item.click();

      await expect(item).toHaveAttribute("aria-checked", "false");
      expect((await readOptions(page)).snapping).toBe(false);

      // The keys are the menu's for as long as it is open.
      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toBeHidden();
      await page.keyboard.press("ControlOrMeta+;");

      expect((await readOptions(page)).snapping).toBe(true);
    });
  });

  test.describe("the target screen", () => {
    test("is picked from the screens over the canvas, and the game's screen is fitted at its new size", async ({ page }) => {
      const picker = page.getByRole("button", { name: /^Target screen/ });

      await expect(picker).toHaveText("Target screen1920 × 1080");
      await picker.hover();
      await expect(page.getByText("Target screen, 1920 × 1080, 16:9", { exact: true })).toBeVisible();

      await picker.click();

      await expect(page.getByRole("menuitemradio", { name: "1920 × 1080" })).toHaveAttribute("aria-checked", "true");

      await page.getByRole("menuitemradio", { name: "1024 × 768" }).click();

      await expect(page.getByRole("menu")).toBeHidden();
      await expect(picker).toHaveText("Target screen1024 × 768");
      expect(await readScreen(page)).toEqual({ width: 1024, height: 768 });

      const stage = await readStage(page);
      const corner = await toWindow(page, { x: 0, y: 0 });
      const far = await toWindow(page, { x: 1024, y: 768 });
      const room = { width: stage.width - RULER - PADDING * 2, height: stage.height - RULER - PADDING * 2 };
      const zoom = Math.min(room.width / 1024, room.height / 768);

      expect((await readCamera(page)).zoom).toBeCloseTo(zoom, 10);
      expect((corner.x + far.x) / 2).toBeCloseTo(stage.x + (stage.width + RULER) / 2, 6);
      expect((corner.y + far.y) / 2).toBeCloseTo(stage.y + (stage.height + RULER) / 2, 6);
    });

    test("is a size of the user's own, typed in place of the picker, which stays as wide as it was", async ({ page }) => {
      const picker = page.getByRole("button", { name: /^Target screen/ });
      const view = page.getByRole("button", { name: "View", exact: true });
      const before = await view.boundingBox();

      await picker.click();
      await page.getByRole("menuitem", { name: "Custom size" }).click();

      const width = page.getByRole("textbox", { name: "Screen width" });
      const height = page.getByRole("textbox", { name: "Screen height" });

      await expect(width).toBeFocused();
      await expect(width).toHaveValue("1920");
      expect(await view.boundingBox()).toEqual(before);

      await page.keyboard.type("1000");
      await page.keyboard.press("Tab");

      await expect(height).toBeFocused();

      await page.keyboard.type("700");
      await page.keyboard.press("Enter");

      await expect(picker).toHaveText("Target screen1000 × 700");
      await expect(picker).toBeFocused();
      expect(await readScreen(page)).toEqual({ width: 1000, height: 700 });
    });

    test("keeps the screen it has when the custom size is given up on with Escape", async ({ page }) => {
      await page.getByRole("button", { name: /^Target screen/ }).click();
      await page.getByRole("menuitem", { name: "Custom size" }).click();
      await page.keyboard.type("1000");
      await page.keyboard.press("Escape");

      await expect(page.getByRole("button", { name: /^Target screen/ })).toHaveText("Target screen1920 × 1080");
      expect(await readScreen(page)).toEqual({ width: 1920, height: 1080 });
    });

    test("takes a custom size when its fields are left with a click, which lands on what was clicked", async ({ page }) => {
      const view = page.getByRole("button", { name: "View", exact: true });

      await page.getByRole("button", { name: /^Target screen/ }).click();
      await page.getByRole("menuitem", { name: "Custom size" }).click();
      await page.keyboard.type("2000");
      await view.click();

      await expect(page.getByRole("menu")).toBeVisible();
      await expect(page.getByRole("button", { name: /^Target screen/ })).toHaveText("Target screen2000 × 1080");
    });

    test("opens for a custom size whatever had the focus before its menu", async ({ page }) => {
      await page.getByRole("button", { name: "Zoom menu" }).click();
      await expect(page.getByRole("menu")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("button", { name: "Zoom menu" })).toBeFocused();

      await page.getByRole("button", { name: /^Target screen/ }).click();
      await page.getByRole("menuitem", { name: "Custom size" }).click();

      await expect(page.getByRole("textbox", { name: "Screen width" })).toBeFocused();
    });

    test("labels the game's screen on the canvas, which the pixels over its corner show", async ({ page }) => {
      const stage = await readStage(page);
      const corner = await toWindow(page, { x: 0, y: 0 });
      const label = { x: Math.round(corner.x - stage.x), y: Math.round(corner.y - stage.y) - 18, width: 110, height: 14 };
      const surround = await readPixels(page, "content", { x: label.x + 300, y: label.y, width: 1, height: 1 });
      const pixels = await readPixels(page, "content", label);
      const written = pixels.filter((value, index) => index % 4 === 0 && value !== surround[0]).length;

      expect(written).toBeGreaterThan(0);
    });
  });

  test.describe("the zoom control", () => {
    test("shows the zoom as a percentage, over the canvas alone, and follows it", async ({ page }) => {
      const field = page.getByRole("textbox", { name: "Zoom" });
      const { zoom } = await readCamera(page);

      await expect(field).toHaveValue(`${Math.round(zoom * 100)}%`);
      await expect(page.getByRole("contentinfo")).not.toContainText("%");

      await page.keyboard.press("ControlOrMeta+0");

      await expect(field).toHaveValue("100%");
    });

    test("zooms to a percentage typed in its field, around the middle of the view, and gives the keys back", async ({ page }) => {
      const field = page.getByRole("textbox", { name: "Zoom" });
      const stage = await readStage(page);
      const middle = { x: stage.x + (stage.width + RULER) / 2, y: stage.y + (stage.height + RULER) / 2 };
      const under = await toWorld(page, middle);

      await field.click();
      await page.keyboard.type("250");
      await page.keyboard.press("Enter");

      await expect(field).toHaveValue("250%");
      await expect(field).not.toBeFocused();
      expect((await readCamera(page)).zoom).toBe(2.5);

      const still = await toWorld(page, middle);

      expect(still.x).toBeCloseTo(under.x, 4);
      expect(still.y).toBeCloseTo(under.y, 4);

      // The keys are the canvas's again: a shortcut that types a character in a field runs.
      await page.keyboard.press("Shift+1");

      await expect(field).not.toHaveValue("250%");
    });

    test("keeps the zoom it had when what was typed is given up on, or is no percentage", async ({ page }) => {
      const field = page.getByRole("textbox", { name: "Zoom" });
      const before = await readCamera(page);

      await field.click();
      await page.keyboard.type("400");
      await page.keyboard.press("Escape");

      await expect(field).not.toBeFocused();
      expect(await readCamera(page)).toEqual(before);

      await field.click();
      await page.keyboard.type("large");
      await page.keyboard.press("Enter");

      expect(await readCamera(page)).toEqual(before);
      await expect(field).toHaveValue(`${Math.round(before.zoom * 100)}%`);
    });

    test("lists the ways to zoom in its menu, each with its shortcut, and runs the one picked", async ({ page }) => {
      const fitted = await readCamera(page);

      await page.getByRole("button", { name: "Zoom menu" }).click();

      await expect(page.getByRole("menuitem")).toHaveText([
        /^Zoom in(Ctrl\+\+|⌘\+)$/,
        /^Zoom out(Ctrl\+-|⌘-)$/,
        /^Zoom to 100%(Ctrl\+0|⌘0)$/,
        /^Zoom to fit(Shift\+1|⇧1)$/,
        /^Zoom to selection(Shift\+2|⇧2)$/,
      ]);
      await expect(page.getByRole("menuitem", { name: /Zoom to selection/ })).toHaveAttribute("aria-disabled", "true");

      await page.getByRole("menuitem", { name: /Zoom to 100%/ }).click();

      await expect(page.getByRole("textbox", { name: "Zoom" })).toHaveValue("100%");

      await page.getByRole("button", { name: "Zoom menu" }).click();
      await page.getByRole("menuitem", { name: /Zoom in/ }).click();

      await expect(page.getByRole("textbox", { name: "Zoom" })).toHaveValue("150%");

      await page.getByRole("button", { name: "Zoom menu" }).click();
      await page.getByRole("menuitem", { name: /Zoom to fit/ }).click();

      await expect.poll(() => readCamera(page)).toEqual(fitted);
    });
  });

  test.describe("the status bar", () => {
    test("says where the pointer is on the game's screen, in canvas units and in pixels, for as long as it is over the stage", async ({ page }) => {
      const units = page.getByTitle("Cursor position, in canvas units");
      const pixels = page.getByTitle("Cursor position, in pixels of the target screen");

      await expect(units).toBeHidden();

      // The middle of the screen is the middle of the canvas: 320 by 224 units, whatever the resolution.
      const middle = await toWindow(page, { x: 960, y: 540 });

      await page.mouse.move(middle.x, middle.y);

      const text = (await units.textContent()) ?? "";
      const [x = 0, y = 0] = [...text.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number);

      expect(Math.abs(x - 320)).toBeLessThan(1.5);
      expect(Math.abs(y - 224)).toBeLessThan(1.5);
      await expect(pixels).toHaveText(/^X 9[56]\dY 5[34]\d px$/);

      // The corner of the screen is the origin, and what is before it is below zero.
      const corner = await toWindow(page, { x: 0, y: 0 });

      await page.mouse.move(corner.x - 20, corner.y - 20);

      await expect(units).toHaveText(/^X -\d+(\.\d+)?Y -\d+(\.\d+)? units$/);
      await expect(pixels).toHaveText(/^X -\d+Y -\d+ px$/);

      await page.mouse.move(100, 400);

      await expect(units).toBeHidden();
    });

    test("keeps what it says apart in a narrow window, which goes without the size of what is selected and where the pointer is", async ({ page }) => {
      const size = page.getByTitle("Size of the selection, in canvas units");
      const larger = page.getByTitle("Size of the selection, in pixels of the target screen");
      const units = page.getByTitle("Cursor position, in canvas units");
      const pixels = page.getByTitle("Cursor position, in pixels of the target screen");
      const name = page.getByTitle("Selection", { exact: true }).locator("span");

      await addTextDraw(page, "Text");

      for (const [width, shown] of [[1280, 2], [1024, 1], [900, 1], [720, 0]] as const) {
        await page.setViewportSize({ width, height: 450 });
        await page.mouse.move(width / 2 - 20, 200);
        await page.mouse.move(width / 2, 220);

        await expect(units).toBeVisible({ visible: shown > 0 });
        await expect(size).toBeVisible({ visible: shown > 0 });
        await expect(larger).toBeVisible({ visible: shown > 1 });
        await expect(pixels).toBeVisible({ visible: shown > 1 });

        // The name of what is selected can be read whole for as long as there is a window to work in.
        if (width >= 1024) {
          expect(await name.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0);
        }

        const [left, right] = await page.getByRole("contentinfo").locator("> div").evaluateAll(groups => groups.map((group) => {
          const inner = [...group.children].map(child => child.getBoundingClientRect()).filter(box => box.width > 0);

          return { start: Math.min(...inner.map(box => box.left)), end: Math.max(...inner.map(box => box.right)) };
        }));

        expect(left!.end).toBeLessThan(right!.start);
        expect(right!.end).toBeLessThanOrEqual(width);
      }
    });

    test("follows the canvas under a pointer that stays where it is", async ({ page }) => {
      const pixels = page.getByTitle("Cursor position, in pixels of the target screen");

      await page.mouse.move(640, 360);

      const before = await pixels.textContent();

      await page.mouse.wheel(0, 200);

      await expect(pixels).not.toHaveText(before ?? "");
    });

    test("keeps every number on its line, however long it gets", async ({ page }) => {
      const units = page.getByTitle("Cursor position, in canvas units");
      const pixels = page.getByTitle("Cursor position, in pixels of the target screen");

      // As far in as the zoom goes and far off the game's screen: a position has its most digits there.
      await page.mouse.move(640, 360);
      await page.keyboard.down("Control");

      for (let turn = 0; turn < 40; turn++) {
        await page.mouse.wheel(0, -500);
      }

      await page.keyboard.up("Control");
      await page.mouse.wheel(-400_000, -400_000);

      await expect(page.getByRole("textbox", { name: "Zoom" })).toHaveValue("6400%");
      await expect(units).toHaveText(/^X -\d{4}\.\d{3}Y -\d{4}\.\d{3} units$/);

      const bar = await page.getByRole("contentinfo").boundingBox();

      for (const readout of [units, pixels]) {
        const box = await readout.boundingBox();

        expect(box?.y).toBeGreaterThanOrEqual(bar?.y ?? 0);
        expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual((bar?.y ?? 0) + (bar?.height ?? 0));
      }

      // And none runs out of the room it has, into the one beside it.
      expect(await page.evaluate("[...document.querySelectorAll('footer [title]')].every(element => element.scrollWidth <= element.clientWidth)")).toBe(true);
    });

    test("stands as far from what is beside it as everything at that end of the bar does, with no line between", async ({ page }) => {
      await page.mouse.move(640, 360);

      const gaps = await page.evaluate<Array<number>>(`(() => {
        const ranges = [...document.querySelector("[data-slot=status-end]").children].map((part) => {
          const range = document.createRange();

          range.selectNodeContents(part);

          return range.getBoundingClientRect();
        });

        return ranges.slice(1).map(({ left }, index) => left - ranges[index].right);
      })()`);

      expect(gaps).toHaveLength(3);
      expect(Math.max(...gaps) - Math.min(...gaps), String(gaps)).toBeLessThan(0.5);
    });

    test("says the same place, with the mark of the rulers on it, when a panel collapses beside a pointer that stays where it is", async ({ page }) => {
      const pixels = page.getByTitle("Cursor position, in pixels of the target screen");

      await page.mouse.move(640, 360);

      const before = await pixels.textContent();

      // The stage starts right behind the toolbox from here on: the pointer is as much further into it as the layers were wide, over the same place.
      await page.keyboard.press("ControlOrMeta+Shift+1");
      await expect.poll(async () => (await readStage(page)).x).toBe(44);

      await expect(pixels).toHaveText(before ?? "");
      expect(await readPixels(page, "overlay", { x: 640 - 44, y: 5, width: 1, height: 1 })).toEqual([0xE8, 0xEB, 0xF5, 255]);
    });
  });

  test.describe("what is kept", () => {
    test("opens with the target screen, the view options and the camera it was left with", async ({ page }) => {
      await page.getByRole("button", { name: /^Target screen/ }).click();
      await page.getByRole("menuitemradio", { name: "2560 × 1080" }).click();
      await expect(page.getByRole("menu")).toBeHidden();
      await page.keyboard.press("ControlOrMeta+'");
      await page.keyboard.press("Shift+R");
      await page.getByRole("button", { name: "View", exact: true }).click();
      await page.getByRole("menuitem", { name: "Grid size" }).click();
      await page.getByRole("menuitemradio", { name: "16 units" }).click();
      await expect(page.getByRole("menu")).toHaveCount(0);
      await page.mouse.move(640, 360);
      await page.mouse.wheel(500, 300);
      await expect.poll(async () => (await readCamera(page)).x).toBeGreaterThan(0);

      const camera = await readCamera(page);

      // The screen and the camera are the project's, which is kept a moment after it changes.
      await expect(page.locator("[data-slot=save-status]")).toHaveText("Saved");
      await page.reload();
      await expect(page.getByRole("img", { name: "Game screen" })).toBeVisible();

      await expect(page.getByRole("button", { name: /^Target screen/ })).toHaveText("Target screen2560 × 1080");
      expect(await readScreen(page)).toEqual({ width: 2560, height: 1080 });
      expect(await readOptions(page)).toEqual({ grid: true, rulers: false, guides: true, snapping: true, outline: false, gridSize: 16 });
      expect(await readCamera(page)).toEqual(camera);
    });
  });
});
