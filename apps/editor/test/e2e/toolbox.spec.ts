import type { Locator, Page } from "@playwright/test";
import type { IPoint } from "@satd/viewport";

import { expect, test } from "@playwright/test";
import { EFont } from "@satd/model";

import { buildGameFiles } from "../../src/test/game.ts";
import { buildModelFiles } from "../../src/test/models.ts";
import { canvasText, canvasToWindow, readSelection, readTextDraws, setTextDraws, tool } from "./helpers/document.helper.ts";
import { playGame, removeFolder, writeFolder } from "./helpers/game.helper.ts";
import { openEditor } from "./helpers/project.helper.ts";
import { beginEmpty } from "./helpers/start.helper.ts";
import { clickCanvas, dragCanvas } from "./helpers/tool.helper.ts";



/**
 * @description
 * Find what says beside the pointer what it carries
 *
 * @param page - The page the editor is on
 * @returns The words
 */
function ghost(page: Page): Locator {
  return page.locator("[data-slot=tool-ghost]");
}

/**
 * @description
 * Find what picks a sprite or a model beside the toolbox
 *
 * @param page - The page the editor is on
 * @returns The picker
 */
function picker(page: Page): Locator {
  return page.locator("[data-slot=tool-picker]");
}

/**
 * @description
 * Take something along with the mouse from its middle, and leave the button down
 *
 * @param page - The page the editor is on
 * @param from - What is taken along
 * @param to - Where the mouse goes with it, in canvas units
 * @returns A promise that settles once the mouse is there
 */
async function carry(page: Page, from: Locator, to: IPoint): Promise<void> {
  const { x, y, width, height } = (await from.boundingBox())!;
  const end = await canvasToWindow(page, to);

  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
}

test.describe("the toolbox", () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
  });

  test("takes a tool up with a click, fills it, and has the next click on the canvas put one there", async ({ page }) => {
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
    await tool(page, "Box").click();
    await expect(tool(page, "Box")).toHaveAttribute("aria-pressed", "true");
    await page.mouse.move(400, 20);
    await expect(tool(page, "Box")).toHaveCSS("background-color", "rgb(31, 111, 229)");
    await clickCanvas(page, { x: 200, y: 200 });

    expect(await readTextDraws(page)).toHaveLength(1);
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
  });

  test("has the icon of the tool that is taken up white on the blue in both looks, under the pointer too", async ({ page }) => {
    for (const colorScheme of ["dark", "light"] as const) {
      await page.emulateMedia({ colorScheme });

      for (const name of ["Box", "Hand"] as const) {
        await tool(page, name).click();
        await expect(tool(page, name).locator("svg")).toHaveCSS("color", "rgb(255, 255, 255)");
        await page.mouse.move(700, 20);
        await expect(tool(page, name).locator("svg")).toHaveCSS("color", "rgb(255, 255, 255)");
      }
    }
  });

  test("makes a thing right where a tool is let go of on the canvas, as a click there does, and one undo takes it back", async ({ page }) => {
    await tool(page, "Box").click();
    await clickCanvas(page, { x: 203, y: 151 });

    const [clicked] = await readTextDraws(page);

    await page.keyboard.press("ControlOrMeta+z");
    await carry(page, tool(page, "Box"), { x: 203, y: 151 });
    await expect(ghost(page)).toHaveText("Box");
    await expect(ghost(page)).toHaveAttribute("data-over", "");
    await page.mouse.up();
    await expect(ghost(page)).toHaveCount(0);

    expect(await readTextDraws(page)).toEqual([clicked]);
    expect(await readSelection(page)).toEqual([clicked!.id]);
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");

    await page.keyboard.press("ControlOrMeta+z");
    expect(await readTextDraws(page)).toEqual([]);
  });

  test("makes nothing outside of the canvas and with Escape, and takes no tool up by that", async ({ page }) => {
    await carry(page, tool(page, "Box"), { x: 200, y: 200 });
    await page.mouse.move(1100, 300);
    await expect(ghost(page)).not.toHaveAttribute("data-over");
    await page.mouse.up();

    await carry(page, tool(page, "Sprite"), { x: 200, y: 200 });
    await page.keyboard.press("Escape");
    await expect(ghost(page)).toHaveCount(0);
    await page.mouse.up();

    expect(await readTextDraws(page)).toEqual([]);
    await expect(tool(page, "Select")).toHaveAttribute("aria-pressed", "true");
    await expect(picker(page)).toHaveCount(0);
  });

  test("catches on what is near as a click does, and lets a text that is dragged there take what is typed next", async ({ page }) => {
    await setTextDraws(page, [{ name: "Icon", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 100, y: 100 }, textSize: { x: 80, y: 60 } }]);
    await carry(page, tool(page, "Sprite"), { x: 181, y: 200 });
    await page.mouse.up();
    expect((await readTextDraws(page))[1]?.position.x).toBe(180);

    await carry(page, tool(page, "Text"), { x: 300, y: 300 });
    await page.mouse.up();
    await expect(canvasText(page)).toBeFocused();
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("Hello");
    expect((await readTextDraws(page))[2]?.text).toBe("Hello");
  });

  test("picks what a sprite shows beside it by name with no files of the game, and goes on with that", async ({ page }) => {
    await tool(page, "Sprite").click();
    await expect(picker(page)).toBeVisible();

    const box = (await picker(page).boundingBox())!;

    expect([box.x - 44, box.width]).toEqual([8, 348]);

    await page.keyboard.type("beat:cross");
    await page.keyboard.press("Enter");
    await expect(picker(page)).toHaveCount(0);
    await clickCanvas(page, { x: 100, y: 100 });
    expect((await readTextDraws(page))[0]).toMatchObject({ font: EFont.SPRITE, text: "LD_BEAT:cross" });

    // The key takes the tool up with what was picked last, and pressed again it opens the picker.
    await page.keyboard.press("Escape");
    await page.keyboard.press("s");
    await expect(picker(page)).toHaveCount(0);
    await dragCanvas(page, { x: 300, y: 100 }, { x: 360, y: 160 });
    expect((await readTextDraws(page))[1]?.text).toBe("LD_BEAT:cross");

    await page.keyboard.press("s");
    await page.keyboard.press("s");
    await expect(picker(page).locator("input")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(picker(page)).toHaveCount(0);
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await expect(tool(page, "Sprite")).toHaveAttribute("aria-pressed", "true");
  });

  test("lets a model be dragged straight out of its picker, which is out of the way meanwhile and back when nothing was made", async ({ page }) => {
    await tool(page, "Model").click();
    await expect(picker(page).locator("input")).toBeFocused();
    await page.keyboard.type("sultan");

    const tile = picker(page).getByRole("button", { name: "Sultan 560" });

    await carry(page, tile, { x: 300, y: 200 });
    await expect(ghost(page)).toHaveText("Sultan");
    await expect(picker(page)).toBeHidden();
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(picker(page)).toBeVisible();
    expect(await readTextDraws(page)).toEqual([]);

    // What is typed goes on in the search, and takes no other tool up.
    await expect(picker(page).locator("input")).toBeFocused();
    await page.keyboard.type(" ");
    await expect(picker(page).locator("input")).toHaveValue("sultan ");

    await carry(page, tile, { x: 300, y: 200 });
    await page.mouse.up();
    await expect(picker(page)).toHaveCount(0);
    expect((await readTextDraws(page))[0]).toMatchObject({ font: EFont.PREVIEW, preview: { model: 560 } });
  });

  test("shows the pictures of the user's own game in its pickers, to pick and to drag from", async ({ page }) => {
    const game = await writeFolder(new Map([...buildGameFiles(), ...buildModelFiles()]));

    await playGame(page, game);
    await tool(page, "Sprite").click();
    await page.keyboard.type("LD_TEST:chit");

    const tile = picker(page).getByRole("button", { name: /^LD_TEST:chit/ });

    await expect(tile).toBeVisible();
    await carry(page, tile, { x: 200, y: 200 });
    await page.mouse.up();
    expect((await readTextDraws(page))[0]?.text).toBe("LD_TEST:chit");
    await removeFolder(game);
  });

  test("is one stop of the keyboard, gone through with the arrow keys, and has its picker give the keys back to the canvas", async ({ page }) => {
    // It stands before the bar with the tabs, which is before the canvas.
    await page.locator("[data-tab]").focus();
    await page.keyboard.press("Shift+Tab");
    await expect(tool(page, "Select")).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.getByRole("toolbar", { name: "Tools" }).getByRole("button", { name: "Help" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(tool(page, "Prefab")).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(tool(page, "Sprite")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(picker(page).locator("input")).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    await page.keyboard.press("Enter");

    // It goes on to what it shows, in the field of its texture.
    await expect.poll(async () => (await readTextDraws(page))[0]?.text).toBe("hud:radarRingPlane");
  });

  test("scrolls in a window too low for all of it, and brings what the keyboard goes to into view", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 256 });
    await tool(page, "Select").focus();
    await page.keyboard.press("End");

    const last = page.getByRole("toolbar", { name: "Tools" }).getByRole("button", { name: "Help" });

    await expect(last).toBeFocused();
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  test("leaves a tool that shows only in part in a low window under the pointer that presses it, where it moved away and Firefox lost the click", async ({ page }) => {
    await page.setViewportSize({ width: 640, height: 256 });

    // The window is made as low as it takes for half of the tool to show.
    const { height, y: top } = (await tool(page, "Model").boundingBox())!;
    const box = (await page.getByRole("toolbar", { name: "Tools" }).boundingBox())!;

    await page.setViewportSize({ width: 640, height: Math.round(256 + top + height / 2 - box.y - box.height) });

    const { x, y, width } = (await tool(page, "Model").boundingBox())!;

    await expect(tool(page, "Model")).not.toBeInViewport({ ratio: 1 });
    await page.mouse.move(x + width / 2, y + 4);
    await page.mouse.down();
    await expect(tool(page, "Model")).toBeFocused();
    expect((await tool(page, "Model").boundingBox())!.y).toBe(y);
    await page.mouse.up();
    await expect(picker(page)).toBeVisible();
  });

  test("opens its pickers under the bar with the tabs, so that one can be gone to, and whole on the screen where a window is too low for that", async ({ page }) => {
    await page.getByRole("button", { name: "New project" }).click();
    await beginEmpty(page);

    const [first, second] = [page.getByRole("tab").first(), page.getByRole("tab").nth(1)];

    await expect(second).toHaveAttribute("aria-selected", "true");

    for (const height of [900, 600, 400]) {
      await page.setViewportSize({ width: 1024, height });
      await tool(page, "Sprite").click();
      await expect(picker(page)).toBeInViewport({ ratio: 1 });

      const { y } = (await picker(page).boundingBox())!;
      const tab = (await first.boundingBox())!;

      expect(y).toBeGreaterThanOrEqual(tab.y + tab.height);
      await page.keyboard.press("Escape");
      await expect(picker(page)).toHaveCount(0);
    }

    await tool(page, "Model").click();
    await expect(picker(page)).toBeVisible();
    await first.click();
    await expect(first).toHaveAttribute("aria-selected", "true");
    await expect(picker(page)).toHaveCount(0);

    await page.setViewportSize({ width: 1024, height: 280 });
    await tool(page, "Sprite").click();
    await expect(picker(page)).toBeInViewport({ ratio: 1 });
  });

  test("has the models of its picker in reach in a window zoomed to four times its size, with nothing of it over anything else", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 256 });
    await tool(page, "Model").click();

    const picker = page.getByRole("dialog", { name: "Pick a model" });
    const customs = picker.getByRole("button", { name: "Custom models" });
    const models = picker.locator("[data-slot=model-grid]");

    await expect(picker.getByRole("searchbox")).toBeFocused();
    await expect(models).toBeAttached();
    expect((await models.boundingBox())!.height).toBeGreaterThan(80);
    expect((await customs.boundingBox())!.y + 24).toBeLessThanOrEqual((await models.boundingBox())!.y);

    // The arrow comes before what was typed is looked for, and waits for that.
    await page.keyboard.type("sultan");
    await page.keyboard.press("ArrowDown");
    await expect(picker.getByRole("button", { name: "Sultan 560" })).toBeFocused();
    await expect(picker.getByRole("button", { name: "Sultan 560" })).toBeInViewport({ ratio: 1 });
  });
});

/**
 * @description
 * Drag something onto the canvas with a finger or with a pen, as the browser hears of either
 *
 * @param page - The page the editor is on
 * @param from - What is dragged
 * @param to - Where it is let go of, in canvas units
 * @param isPen - Whether it is a pen
 * @returns A promise that settles with what is said to be carried just before it is let go of
 */
async function dragByHand(page: Page, from: Locator, to: IPoint, isPen: boolean): Promise<string | null> {
  const session = await page.context().newCDPSession(page);
  const box = (await from.boundingBox())!;
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const end = await canvasToWindow(page, to);
  const send = async (type: "end" | "move" | "start", { x, y }: IPoint): Promise<void> => {
    if (isPen) {
      const types = { start: "mousePressed", move: "mouseMoved", end: "mouseReleased" } as const;

      await session.send("Input.dispatchMouseEvent", { type: types[type], x, y, button: "left", buttons: type === "end" ? 0 : 1, clickCount: type === "move" ? 0 : 1, pointerType: "pen" });
    }
    else {
      const types = { start: "touchStart", move: "touchMove", end: "touchEnd" } as const;

      await session.send("Input.dispatchTouchEvent", { type: types[type], touchPoints: type === "end" ? [] : [{ x, y }] });
    }
  };

  await send("start", start);

  // It leaves the picker to its side: up and down a finger scrolls what is in it.
  for (let step = 1; step <= 8; step++) {
    await send("move", { x: start.x + (end.x - start.x) * step / 8, y: start.y + (end.y - start.y) * Math.max(0, step - 2) / 6 });
  }

  const carried = await ghost(page).textContent();

  await send("end", end);
  await expect(ghost(page)).toHaveCount(0);

  return carried;
}

test.describe("the toolbox under a finger and a pen", () => {
  test.use({ hasTouch: true });

  for (const isPen of [false, true]) {
    test(`makes a thing where a tool, or a picture of a picker, is dragged to with ${isPen ? "a pen" : "a finger"}`, async ({ page }) => {
      await openEditor(page);
      expect(await dragByHand(page, tool(page, "Box"), { x: 200, y: 200 }, isPen)).toBe("Box");
      expect(await readTextDraws(page)).toHaveLength(1);

      await tool(page, "Sprite").click();
      await picker(page).getByRole("searchbox").fill("beat:cross");
      expect(await dragByHand(page, picker(page).getByRole("button", { name: "LD_BEAT:cross" }), { x: 300, y: 240 }, isPen)).toBe("LD_BEAT:cross");
      await expect(picker(page)).toHaveCount(0);
      expect((await readTextDraws(page))[1]?.text).toBe("LD_BEAT:cross");

      await page.keyboard.press("ControlOrMeta+Alt+k");
      await tool(page, "Prefab").click();
      expect(await dragByHand(page, picker(page).getByRole("button", { name: "Prefab 1 1 TextDraw" }), { x: 400, y: 100 }, isPen)).toBe("Prefab 1");
      expect(await readTextDraws(page)).toHaveLength(3);
    });
  }

  test("scrolls the names of a picker with a finger that goes up, and carries none of them", async ({ page }) => {
    await openEditor(page);
    await tool(page, "Sprite").click();

    const name = picker(page).getByRole("button", { name: "hud:radar_airYard" });
    const { x, y } = (await name.boundingBox())!;
    const session = await page.context().newCDPSession(page);

    await session.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x + 40, y: y + 12 }] });

    for (let step = 1; step <= 8; step++) {
      await session.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + 40, y: y + 12 - step * 15 }] });
    }

    await expect(ghost(page)).toHaveCount(0);
    await session.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await expect.poll(async () => (await name.boundingBox())!.y).toBeLessThan(y - 60);
    expect(await readTextDraws(page)).toEqual([]);
  });
});
