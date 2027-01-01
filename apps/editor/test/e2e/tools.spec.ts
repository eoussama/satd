import { expect, test } from "@playwright/test";
import { EAlignment, EFont, EScope } from "@satd/model";

import { readPawn } from "./helpers/code.helper.ts";
import { canvasText, canvasToWindow, layer, layerAction, property, readSelection, readSteps, readTextDraws, setTextDraws } from "./helpers/document.helper.ts";
import { closeSettings, openSettings } from "./helpers/project.helper.ts";
import { readCamera, readStage, readStageCursor } from "./helpers/stores.helper.ts";
import { clickCanvas, dragCanvas, findCursor, readPlaces, readTextDraw, showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * A sprite 40 units wide and as high, at a place of the canvas
 *
 * @param name - Its name
 * @param x - Its position across the canvas, in canvas units
 * @param y - Its position down the canvas, in canvas units
 * @returns What tells it from a new TextDraw
 */
function sprite(name: string, x: number, y: number): Parameters<typeof setTextDraws>[1][number] {
  return { name, text: "hud:radardisc", font: EFont.SPRITE, position: { x, y }, textSize: { x: 40, y: 40 } };
}

test.describe("the tools of the canvas", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test.describe("selecting", () => {
    test.beforeEach(async ({ page }) => {
      await setTextDraws(page, [sprite("Below", 100, 100), sprite("Above", 120, 120), sprite("Apart", 300, 200)]);
    });

    test("picks the TextDraw on top with a click, the one below with a second, and nothing on nothing", async ({ page }) => {
      await clickCanvas(page, { x: 130, y: 130 });

      expect(await readSelection(page)).toEqual(["Above"]);
      await expect(layer(page, "Above")).toHaveAttribute("aria-selected", "true");
      await expect(property(page, "Name")).toHaveValue("Above");

      await clickCanvas(page, { x: 130, y: 130 });

      expect(await readSelection(page)).toEqual(["Below"]);

      await clickCanvas(page, { x: 400, y: 50 });

      expect(await readSelection(page)).toEqual([]);
    });

    test("picks the one on top again once something came between two clicks in one place", async ({ page }) => {
      const between = [
        async () => property(page, "Name").click(),
        async () => page.keyboard.press("ControlOrMeta+0"),
        async () => page.keyboard.press("ControlOrMeta+c"),
      ];

      for (const happen of between) {
        await clickCanvas(page, { x: 130, y: 130 });
        await happen();
        await clickCanvas(page, { x: 130, y: 130 });

        expect(await readSelection(page)).toEqual(["Above"]);

        await clickCanvas(page, { x: 450, y: 50 });
      }
    });

    test("leaves out what is hidden or locked when everything is selected, and what is locked when it is deleted", async ({ page }) => {
      await layer(page, "Below").hover();
      await layerAction(page, "Below", "lock").click();
      await layer(page, "Above").hover();
      await layerAction(page, "Above", "hide").click();
      await clickCanvas(page, { x: 450, y: 50 });
      await page.keyboard.press("ControlOrMeta+a");

      expect(await readSelection(page)).toEqual(["Apart"]);

      // A locked one can still be picked in the list, and stays when the others go.
      await layer(page, "Below").click({ modifiers: ["ControlOrMeta"] });
      await page.keyboard.press("Delete");

      expect(await readPlaces(page)).toEqual(["Below 100 100", "Above 120 120"]);
      await expect(page.getByRole("button", { name: "Delete", exact: true })).toBeDisabled();
    });

    test("adds a TextDraw and takes it out with Shift and with Control or Command", async ({ page }) => {
      await clickCanvas(page, { x: 110, y: 110 });
      await clickCanvas(page, { x: 320, y: 220 }, { keys: ["Shift"] });

      expect(await readSelection(page)).toEqual(["Below", "Apart"]);

      await clickCanvas(page, { x: 110, y: 110 }, { keys: ["ControlOrMeta"] });

      expect(await readSelection(page)).toEqual(["Apart"]);
    });

    test("passes through what is locked, and does not find what is hidden", async ({ page }) => {
      await layer(page, "Above").hover();
      await layerAction(page, "Above", "lock").click();
      await clickCanvas(page, { x: 130, y: 130 });

      expect(await readSelection(page)).toEqual(["Below"]);

      await layer(page, "Below").hover();
      await layerAction(page, "Below", "hide").click();
      await clickCanvas(page, { x: 130, y: 130 });

      expect(await readSelection(page)).toEqual([]);
    });

    test("picks what stands beside a large text, and not the text by the empty end of the cell its last letter is cut from", async ({ page }) => {
      await setTextDraws(page, [
        { name: "Panel", text: "_", useBox: true, position: { x: 100, y: 100 }, textSize: { x: 500, y: 0 }, letterSize: { x: 0, y: 12 } },
        { name: "Speed", text: "128", scope: EScope.PLAYER, alignment: EAlignment.RIGHT, position: { x: 300, y: 120 }, letterSize: { x: 1.5, y: 6 }, shadow: 0 },
      ]);

      await clickCanvas(page, { x: 290, y: 150 });
      expect(await readSelection(page)).toEqual(["Speed"]);

      await clickCanvas(page, { x: 308, y: 150 });
      expect(await readSelection(page)).toEqual(["Panel"]);
    });

    test("takes everything a rectangle touches, or with Alt what it encloses, and what was selected on Escape", async ({ page }) => {
      await dragCanvas(page, { x: 60, y: 60 }, { x: 130, y: 130 });

      expect(await readSelection(page)).toEqual(["Below", "Above"]);

      await dragCanvas(page, { x: 60, y: 60 }, { x: 150, y: 150 }, { keys: ["Alt"] });

      expect(await readSelection(page)).toEqual(["Below"]);

      await dragCanvas(page, { x: 280, y: 180 }, { x: 310, y: 210 }, { keys: ["Shift"] });

      expect(await readSelection(page)).toEqual(["Below", "Apart"]);

      await dragCanvas(page, { x: 400, y: 50 }, { x: 60, y: 300 }, { holds: true });
      await page.keyboard.press("Escape");
      await page.mouse.up();

      expect(await readSelection(page)).toEqual(["Below", "Apart"]);

      await page.keyboard.press("Escape");

      expect(await readSelection(page)).toEqual([]);
    });
  });

  test.describe("moving", () => {
    test.beforeEach(async ({ page }) => {
      await setTextDraws(page, [sprite("Icon", 100, 100), sprite("Apart", 300, 203)]);
    });

    test("takes what is dragged along as one step, which undo takes back with what was selected", async ({ page }) => {
      const steps = await readSteps(page);

      await dragCanvas(page, { x: 120, y: 120 }, { x: 177, y: 157 });

      expect(await readPlaces(page)).toEqual(["Icon 157 137", "Apart 300 203"]);
      expect(await readSelection(page)).toEqual(["Icon"]);
      expect(await readSteps(page)).toBe(steps + 1);

      await clickCanvas(page, { x: 450, y: 50 });
      await page.keyboard.press("ControlOrMeta+z");

      expect(await readPlaces(page)).toEqual(["Icon 100 100", "Apart 300 203"]);
      expect(await readSelection(page)).toEqual(["Icon"]);
    });

    test("takes the TextDraw that lies on the one a click selected, by a drag and by a right click", async ({ page }) => {
      await setTextDraws(page, [{ ...sprite("Panel", 100, 100), textSize: { x: 300, y: 200 } }, sprite("Button", 200, 150)]);
      await showUnits(page);
      await clickCanvas(page, { x: 120, y: 280 });

      expect(await readSelection(page)).toEqual(["Panel"]);

      const { x, y } = await canvasToWindow(page, { x: 220, y: 170 });

      await page.mouse.click(x, y, { button: "right" });
      await expect(page.getByRole("menu")).toBeVisible();

      expect(await readSelection(page)).toEqual(["Button"]);

      await page.keyboard.press("Escape");
      await expect(page.getByRole("menu")).toBeHidden();
      await clickCanvas(page, { x: 120, y: 280 });
      await dragCanvas(page, { x: 220, y: 170 }, { x: 250, y: 183 }, { keys: ["ControlOrMeta"] });

      expect(await readPlaces(page)).toEqual(["Panel 100 100", "Button 230 163"]);
    });

    test("takes the one that was picked in the list, though it lies under a larger one", async ({ page }) => {
      await setTextDraws(page, [sprite("Button", 200, 150), { ...sprite("Cover", 100, 100), textSize: { x: 300, y: 200 } }]);
      await showUnits(page);
      await layer(page, "Button").click();
      await dragCanvas(page, { x: 220, y: 170 }, { x: 250, y: 183 }, { keys: ["ControlOrMeta"] });

      expect(await readPlaces(page)).toEqual(["Button 230 163", "Cover 100 100"]);
    });

    test("pans the canvas while it is held at the edge of the stage, and stays under the pointer", async ({ page }) => {
      const before = await readCamera(page);
      const stage = await readStage(page);
      const from = await canvasToWindow(page, { x: 120, y: 120 });
      const grabbed = from.x - (await canvasToWindow(page, { x: 100, y: 100 })).x;
      const edge = { x: stage.x + stage.width + 20, y: from.y };

      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(edge.x - 100, edge.y);
      await page.mouse.move(edge.x, edge.y);
      await expect.poll(async () => (await readCamera(page)).x - before.x).toBeGreaterThan(200);

      // Back from the edge it stops, and the TextDraw is where the pointer has it.
      await page.mouse.move(edge.x - 200, edge.y);

      const after = await readCamera(page);

      await page.mouse.up();

      const { x } = await canvasToWindow(page, (await readTextDraw(page, "Icon")).position);

      // As far as rounding its position, or an edge it caught on, has it.
      expect(await readCamera(page)).toEqual(after);
      expect(Math.abs(x + grabbed - (edge.x - 200))).toBeLessThan(12);
    });

    test("catches on the edge of another TextDraw, and not with Control or Command held", async ({ page }) => {
      await showUnits(page);
      // Two units off the top of the other one, which is nearer than snapping reaches.
      await dragCanvas(page, { x: 120, y: 120 }, { x: 197, y: 221 });

      expect((await readTextDraw(page, "Icon")).position).toEqual({ x: 177, y: 203 });

      await page.keyboard.press("ControlOrMeta+z");
      await dragCanvas(page, { x: 120, y: 120 }, { x: 197, y: 221 }, { keys: ["ControlOrMeta"] });

      expect((await readTextDraw(page, "Icon")).position).toEqual({ x: 177, y: 201 });
    });

    test("keeps to one axis with Shift, drags a copy with Alt and gives up on Escape", async ({ page }) => {
      await showUnits(page);
      await dragCanvas(page, { x: 120, y: 120 }, { x: 177, y: 131 }, { keys: ["Shift"] });

      expect((await readTextDraw(page, "Icon")).position).toEqual({ x: 157, y: 100 });

      await dragCanvas(page, { x: 177, y: 120 }, { x: 177, y: 351 }, { keys: ["Alt"] });

      expect(await readPlaces(page)).toEqual(["Icon 157 100", "Icon2 157 331", "Apart 300 203"]);
      expect(await readSelection(page)).toEqual(["Icon2"]);

      const steps = await readSteps(page);

      await dragCanvas(page, { x: 177, y: 351 }, { x: 77, y: 51 }, { holds: true });

      // The numbers of the panel go along with the drag, and are what they were once it is given up.
      await expect(property(page, "Position X")).toHaveValue("57");
      await expect(property(page, "Position Y")).toHaveValue("31");

      await page.keyboard.press("Escape");

      await expect(property(page, "Position X")).toHaveValue("157");
      await expect(property(page, "Position Y")).toHaveValue("331");

      await page.mouse.up();

      expect((await readTextDraw(page, "Icon2")).position).toEqual({ x: 157, y: 331 });
      expect(await readSteps(page)).toBe(steps);
    });

    test("keeps the copies of several together, in the layers and in the exported code", async ({ page }) => {
      await setTextDraws(page, [sprite("Picture", 100, 100), { name: "Price", text: "$500", position: { x: 100, y: 144 } }, sprite("Arrow", 400, 300)]);
      await layer(page, "Picture").click();
      await layer(page, "Price").click({ modifiers: ["Shift"] });
      await dragCanvas(page, { x: 120, y: 120 }, { x: 220, y: 120 }, { keys: ["Alt"] });

      await expect(page.getByRole("treeitem").filter({ hasText: /^(Picture|Price|Arrow)/ })).toHaveText([/^Arrow/, /^Price2/, /^Picture2/, /^Price/, /^Picture/]);
      expect(await readSelection(page)).toEqual(["Picture2", "Price2"]);

      await page.keyboard.press("ControlOrMeta+.");
      await expect.poll(async () => (await readPawn(page)).match(/^\w+(?= = TextDrawCreate)/gm)).toEqual(["Picture", "Price", "Picture2", "Price2", "Arrow"]);
    });

    test("goes as far again when a copy that was moved is duplicated, by a drag with Alt or by the keys", async ({ page }) => {
      await setTextDraws(page, [sprite("Icon", 20, 100)]);
      await dragCanvas(page, { x: 40, y: 120 }, { x: 110, y: 120 }, { keys: ["Alt", "ControlOrMeta"] });
      await page.keyboard.press("ControlOrMeta+d");
      await page.keyboard.press("ControlOrMeta+d");

      expect(await readPlaces(page)).toEqual(["Icon 20 100", "Icon2 90 100", "Icon3 160 100", "Icon4 230 100"]);

      await layer(page, "Icon").click();
      await page.keyboard.press("ControlOrMeta+d");
      await page.keyboard.press("Shift+ArrowDown");
      await page.keyboard.press("Shift+ArrowDown");
      await page.keyboard.press("ControlOrMeta+d");

      expect(await readPlaces(page)).toEqual(["Icon 20 100", "Icon5 28 128", "Icon6 36 156", "Icon2 90 100", "Icon3 160 100", "Icon4 230 100"]);
    });

    test("goes on when another button is pressed in the middle, and opens no menu over it", async ({ page }) => {
      await dragCanvas(page, { x: 120, y: 120 }, { x: 177, y: 157 }, { holds: true });

      const from = await canvasToWindow(page, { x: 177, y: 157 });
      const to = await canvasToWindow(page, { x: 180, y: 157 });

      await page.mouse.click(from.x, from.y, { button: "right" });
      await expect(page.getByRole("menu")).toBeHidden();
      await page.mouse.move(to.x, to.y);
      await page.mouse.up();

      expect(await readPlaces(page)).toEqual(["Icon 160 137", "Apart 300 203"]);

      await page.keyboard.press("ControlOrMeta+z");

      expect(await readPlaces(page)).toEqual(["Icon 100 100", "Apart 300 203"]);
    });

    test("nudges with the arrow keys, by as much as the settings say", async ({ page }) => {
      await clickCanvas(page, { x: 120, y: 120 });

      const steps = await readSteps(page);

      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Shift+ArrowDown");

      expect((await readTextDraw(page, "Icon")).position).toEqual({ x: 102, y: 110 });
      expect(await readSteps(page)).toBeGreaterThan(steps);

      const settings = await openSettings(page, "Canvas");

      await settings.getByRole("spinbutton", { name: "Nudge", exact: true }).fill("5");
      await page.keyboard.press("Enter");
      await closeSettings(page);
      await page.keyboard.press("ArrowLeft");

      expect((await readTextDraw(page, "Icon")).position).toEqual({ x: 97, y: 110 });
    });
  });

  test("moves as the settings have it: what it catches on, from how far, and on which step", async ({ page }) => {
    await setTextDraws(page, [sprite("Icon", 100, 100), sprite("Apart", 300, 163)]);
    await showUnits(page);

    const settings = await openSettings(page, "Canvas");

    await settings.getByRole("switch", { name: "TextDraws" }).click();
    await closeSettings(page);
    await dragCanvas(page, { x: 120, y: 120 }, { x: 197, y: 181 });

    expect((await readTextDraw(page, "Icon")).position).toEqual({ x: 177, y: 161 });

    await page.keyboard.press("ControlOrMeta+z");
    await openSettings(page, "Canvas");
    await settings.getByRole("switch", { name: "TextDraws" }).click();
    await settings.getByRole("spinbutton", { name: "Snapping distance" }).fill("1");
    await page.keyboard.press("Enter");
    await closeSettings(page);
    await dragCanvas(page, { x: 120, y: 120 }, { x: 197, y: 181 });

    expect((await readTextDraw(page, "Icon")).position).toEqual({ x: 177, y: 161 });

    await page.keyboard.press("ControlOrMeta+z");
    await openSettings(page, "Canvas");
    await settings.getByRole("spinbutton", { name: "Rounding step" }).fill("25");
    await page.keyboard.press("Enter");
    await closeSettings(page);
    await dragCanvas(page, { x: 120, y: 120 }, { x: 188, y: 188 });

    expect((await readTextDraw(page, "Icon")).position).toEqual({ x: 175, y: 175 });
  });

  test.describe("resizing", () => {
    test("drags a corner of a sprite, whose size and position follow, and mirrors it past its other side", async ({ page }) => {
      await setTextDraws(page, [sprite("Icon", 200, 200)]);
      await showUnits(page);
      await clickCanvas(page, { x: 220, y: 220 });
      await dragCanvas(page, { x: 200, y: 200 }, { x: 171, y: 183 });

      const larger = await readTextDraw(page, "Icon");

      expect(larger.position).toEqual({ x: 171, y: 183 });
      expect(larger.textSize).toEqual({ x: 69, y: 57 });

      await dragCanvas(page, { x: 240, y: 211 }, { x: 141, y: 211 });

      const mirrored = await readTextDraw(page, "Icon");

      expect(mirrored.position).toEqual({ x: 171, y: 183 });
      expect(mirrored.textSize).toEqual({ x: -30, y: 57 });
    });

    test("moves the edge a text wraps at with the handle on its side, and scales its letters from the bottom", async ({ page }) => {
      await setTextDraws(page, [{ name: "Body", text: "A text long enough to take two lines or more", font: EFont.SUBTITLES, position: { x: 100, y: 100 }, letterSize: { x: 0.4, y: 1.6 }, textSize: { x: 300, y: 0 } }]);
      await clickCanvas(page, { x: 110, y: 108 });

      const [first] = await readTextDraws(page);

      expect(await readSelection(page)).toEqual(["Body"]);

      // The frame ends where the lines wrap. Its middle is found with the cursor, which says where the handle is.
      const found = await findCursor(page, { x: 300, y: 100 }, "ew-resize");

      await dragCanvas(page, found, { x: found.x - 63, y: found.y });

      const narrower = await readTextDraw(page, "Body");

      expect(narrower.textSize.x).toBeCloseTo(237, 0);
      expect(narrower.letterSize).toEqual(first!.letterSize);
      expect(narrower.position).toEqual(first!.position);

      await expect(property(page, "Right edge, text size X")).toHaveValue(String(narrower.textSize.x));

      const bottom = await findCursor(page, { x: 168, y: 110 }, "ns-resize");

      await dragCanvas(page, bottom, { x: bottom.x, y: bottom.y + 30 });

      const taller = await readTextDraw(page, "Body");

      expect(taller.letterSize.y).toBeGreaterThan(narrower.letterSize.y);
      expect(taller.letterSize.x).toBe(narrower.letterSize.x);
      expect(taller.textSize).toEqual(narrower.textSize);
    });

    test("moves the edge a text wraps at by the edge itself, where a line of text is too low for a handle to show on it", async ({ page }) => {
      await setTextDraws(page, [{ name: "Line", text: "Two words", font: EFont.SUBTITLES, position: { x: 100, y: 100 }, letterSize: { x: 0.3, y: 1 }, textSize: { x: 300, y: 0 }, shadow: 0 }]);
      await clickCanvas(page, { x: 110, y: 105 });

      const [first] = await readTextDraws(page);
      const edge = await findCursor(page, { x: 301, y: 100 }, "ew-resize");

      await dragCanvas(page, edge, { x: edge.x + 60, y: edge.y });

      const wider = await readTextDraw(page, "Line");

      expect(wider).toEqual({ ...first, textSize: { x: 360, y: 0 } });
    });

    test("scales several together by the frame around them, as one step, and tells how large they are", async ({ page }) => {
      const steps = await readSteps(page);

      // They are 100 by 80 together, from (200, 200).
      await setTextDraws(page, [sprite("Icon", 200, 200), sprite("Other", 260, 240), { name: "Title", text: "Hi", position: { x: 210, y: 250 }, letterSize: { x: 0.3, y: 1 }, shadow: 0 }]);
      await page.keyboard.press("ControlOrMeta+a");
      await dragCanvas(page, { x: 300, y: 280 }, { x: 350, y: 320 }, { keys: ["ControlOrMeta"], holds: true });

      await expect(page.getByTitle("Size of the selection, in canvas units")).toHaveText("150 × 120 units");

      await page.mouse.up();
      await page.keyboard.up("ControlOrMeta");

      const [icon, other, title] = await readTextDraws(page);

      expect([icon?.position, icon?.textSize]).toEqual([{ x: 200, y: 200 }, { x: 60, y: 60 }]);
      expect([other?.position, other?.textSize]).toEqual([{ x: 290, y: 260 }, { x: 60, y: 60 }]);
      expect(title?.position).toEqual({ x: 215, y: 275 });
      expect(title?.letterSize.x).toBeCloseTo(0.45, 3);
      expect(title?.letterSize.y).toBeCloseTo(1.5, 3);
      expect(await readSteps(page)).toBe(steps + 2);

      await page.keyboard.press("ControlOrMeta+z");

      expect(await readPlaces(page)).toEqual(["Icon 200 200", "Other 260 240", "Title 210 250"]);
      expect(await readSelection(page)).toEqual(["Icon", "Other", "Title"]);
    });

    test("gives up on Escape, and keeps the shape with Shift", async ({ page }) => {
      await setTextDraws(page, [sprite("Icon", 200, 200)]);
      await clickCanvas(page, { x: 220, y: 220 });
      await dragCanvas(page, { x: 240, y: 240 }, { x: 281, y: 251 }, { holds: true });
      await page.keyboard.press("Escape");
      await page.mouse.up();

      expect((await readTextDraw(page, "Icon")).textSize).toEqual({ x: 40, y: 40 });

      await dragCanvas(page, { x: 240, y: 240 }, { x: 273, y: 262 }, { keys: ["Shift"] });

      const { textSize } = await readTextDraw(page, "Icon");

      expect(textSize.x).toBeGreaterThan(40);
      expect(textSize.x).toBe(textSize.y);
    });
  });

  test("edits the text of what is double clicked, and has what is typed after Enter in place of the text of a copy", async ({ page }) => {
    await setTextDraws(page, [{ name: "Title", text: "Hello", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 } }]);

    const { x, y } = await canvasToWindow(page, { x: 110, y: 115 });

    await page.mouse.dblclick(x, y);

    await expect(canvasText(page)).toBeFocused();

    await page.keyboard.press("End");
    await page.keyboard.type(" there");
    await page.keyboard.press("Escape");

    await expect(canvasText(page)).toHaveCount(0);
    expect((await readTextDraw(page, "Title")).text).toBe("Hello there");
    expect(await readSelection(page)).toEqual(["Title"]);

    await page.keyboard.press("ControlOrMeta+d");
    await page.keyboard.press("Enter");

    await expect(canvasText(page)).toBeFocused();

    await page.keyboard.type("Goodbye");

    expect((await readTextDraws(page)).map(textdraw => textdraw.text)).toEqual(["Hello there", "Goodbye"]);
  });

  test("brings the text of what is hidden on the canvas into view, however far down the properties are scrolled", async ({ page }) => {
    await setTextDraws(page, [{ name: "Title", text: "Hello", position: { x: 100, y: 100 }, letterSize: { x: 1, y: 4 } }]);

    const { x, y } = await canvasToWindow(page, { x: 110, y: 115 });

    await page.mouse.click(x, y);
    await property(page, "Outline size").scrollIntoViewIfNeeded();
    await page.getByRole("switch", { name: "Even letter widths" }).scrollIntoViewIfNeeded();

    await expect(property(page, "Text")).not.toBeInViewport();

    await page.evaluate("window.__SATD__.document.getState().setHidden(['Title'], true)");
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("Enter");

    await expect(property(page, "Text")).toBeFocused();
    await expect(property(page, "Text")).toBeInViewport({ ratio: 1 });
  });

  test("opens what picks a model or the color of a box with a double click and with Enter, and has the keys back once it closes", async ({ page }) => {
    await setTextDraws(page, [
      { name: "Car", font: EFont.PREVIEW, position: { x: 100, y: 100 }, textSize: { x: 100, y: 100 }, preview: { model: 411, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1] } },
      { name: "Panel", text: "_", useBox: true, position: { x: 300, y: 100 }, letterSize: { x: 0, y: 10 }, textSize: { x: 400, y: 0 } },
    ]);

    const car = await canvasToWindow(page, { x: 150, y: 150 });
    const panel = await canvasToWindow(page, { x: 350, y: 130 });
    const models = page.getByRole("dialog", { name: "Pick a model" });

    await page.mouse.dblclick(car.x, car.y);
    await expect(models).toBeVisible();
    await models.getByRole("button", { name: "Bullet 541" }).click();
    await expect(models).toBeHidden();

    expect((await readTextDraw(page, "Car")).preview.model).toBe(541);

    // The arrow keys nudge the TextDraw again, and Enter opens the dialog once more.
    await page.keyboard.press("ArrowRight");

    expect((await readTextDraw(page, "Car")).position.x).toBe(101);

    await page.keyboard.press("Enter");
    await expect(models).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(models).toBeHidden();

    await page.mouse.dblclick(panel.x, panel.y);
    await expect(page.getByRole("slider", { name: "Hue" })).toBeVisible();

    expect(await readSelection(page)).toEqual(["Panel"]);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("slider", { name: "Hue" })).toBeHidden();
    await page.keyboard.press("Delete");

    expect(await readPlaces(page)).toEqual(["Car 101 100"]);
  });

  test("puts the caret in the name of a texture where there are none to pick from", async ({ page }) => {
    await setTextDraws(page, [sprite("Icon", 200, 200)]);

    const { x, y } = await canvasToWindow(page, { x: 220, y: 220 });

    await page.mouse.dblclick(x, y);

    await expect(property(page, "Picture, texture")).toBeFocused();
    expect(await readSelection(page)).toEqual(["Icon"]);
  });

  test("shows the frame of the focus around the canvas where the Tab key brought it there, and not after a click and a key", async ({ page }) => {
    await setTextDraws(page, [sprite("Icon", 200, 200)]);

    const readFrame = async (): Promise<string> => page.evaluate<string>("getComputedStyle(document.querySelector('[data-slot=canvas]'), '::after').borderTopWidth");

    await clickCanvas(page, { x: 220, y: 220 });
    await page.keyboard.press("ArrowRight");

    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    expect((await readTextDraw(page, "Icon")).position.x).toBe(201);
    expect(await readFrame()).not.toBe("2px");

    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");

    await expect(page.getByRole("application", { name: "Canvas" })).toBeFocused();
    expect(await readFrame()).toBe("2px");
  });

  test("types into a new text right after it is added, over the words it comes with", async ({ page }) => {
    await page.keyboard.press("t");
    await page.keyboard.press("Enter");

    await expect(canvasText(page)).toBeFocused();

    await page.keyboard.type("Speed");

    expect((await readTextDraws(page))[0]?.text).toBe("Speed");
  });

  test("says with the cursor what a press would do, and in the status bar what is selected and how large", async ({ page }) => {
    await setTextDraws(page, [sprite("Icon", 200, 200)]);

    const over = async (x: number, y: number): Promise<string> => {
      const place = await canvasToWindow(page, { x, y });

      await page.mouse.move(place.x, place.y);

      return readStageCursor(page);
    };

    expect(await over(400, 100)).toBe("auto");
    expect(await over(215, 212)).toBe("move");

    await clickCanvas(page, { x: 215, y: 212 });

    expect(await over(240, 240)).toBe("nwse-resize");
    expect(await over(240, 200)).toBe("nesw-resize");
    expect(await over(200, 220)).toBe("ew-resize");
    expect(await over(220, 200)).toBe("ns-resize");

    await expect(page.getByTitle("Selection", { exact: true })).toHaveText("Icon");
    await expect(page.getByTitle("Size of the selection, in canvas units")).toHaveText("40 × 40 units");
    await expect(page.getByTitle("Size of the selection, in pixels of the target screen")).toHaveText("40 × 40 px");
  });
});
