import type { Page } from "@playwright/test";

import { expect, test } from "@playwright/test";

import { canvasToWindow, layer, property, readSteps } from "./helpers/document.helper.ts";
import { groupRow, readNest, readTree, readUnits, setNest } from "./helpers/group.helper.ts";
import { beginEmpty } from "./helpers/start.helper.ts";
import { clickCanvas, dragCanvas, readPlaces, showUnits } from "./helpers/tool.helper.ts";



/**
 * @description
 * Click twice in one place of the canvas, as a double click
 *
 * @param page - The page the editor is on
 * @param x - Where, across the canvas
 * @returns A promise that settles once it is clicked
 */
async function doubleClick(page: Page, x: number): Promise<void> {
  const place = await canvasToWindow(page, { x, y: 220 });

  await page.mouse.dblclick(place.x, place.y);
}

test.describe("groups", () => {
  // From the left: A, then Card with B, and Buttons with C and D in it, then E. Each is 40 wide, and the middles are 60 apart from 40 on.
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
    await setNest(page, "A", { Card: ["B", { Buttons: ["C", "D"] }] }, "E");
  });

  test.describe("worked in as in a frame of their own", () => {
    test("take what is drawn, added and pasted while they are gone into, also where it goes outside of them", async ({ page }) => {
      await clickCanvas(page, { x: 280, y: 220 });
      await page.keyboard.press("ControlOrMeta+c");
      await doubleClick(page, 100);
      expect(await readUnits(page)).toEqual(["B"]);

      await page.keyboard.press("b");
      await dragCanvas(page, { x: 400, y: 300 }, { x: 460, y: 340 });
      await page.keyboard.press("ControlOrMeta+v");

      expect((await readNest(page)).filter(name => name.startsWith("Card/"))).toEqual(["Card/B", "Card/Buttons/C", "Card/Buttons/D", "Card/TextDraw1", "Card/E2"]);

      await clickCanvas(page, { x: 40, y: 220 });
      await page.keyboard.press("ControlOrMeta+v");
      expect((await readNest(page)).filter(name => !name.includes("/"))).toEqual(["A", "E", "E3"]);
    });

    test("have Ctrl+A select what is beside in them first, and everything with the next press", async ({ page }) => {
      await doubleClick(page, 100);
      await page.keyboard.press("ControlOrMeta+a");
      expect(await readUnits(page)).toEqual(["[Buttons]", "B"]);

      await page.keyboard.press("ControlOrMeta+a");
      expect(await readUnits(page)).toEqual(["[Card]", "A", "E"]);
    });

    test("are gone into with Enter where TextDraws are selected beside them, which stay selected", async ({ page }) => {
      await page.getByRole("application", { name: "Canvas" }).focus();
      await page.keyboard.press("ControlOrMeta+a");
      await page.keyboard.press("Enter");

      expect(await readUnits(page)).toEqual(["[Buttons]", "A", "B", "E"]);
    });
  });

  test.describe("made and taken apart", () => {
    test("with the keys, each as one step that undo takes back with what was selected", async ({ page }) => {
      await clickCanvas(page, { x: 40, y: 220 });
      await clickCanvas(page, { x: 280, y: 220 }, { keys: ["Shift"] });
      await page.keyboard.press("ControlOrMeta+g");

      expect(await readNest(page)).toEqual(["Card/B", "Card/Buttons/C", "Card/Buttons/D", "Group 1/A", "Group 1/E"]);
      expect(await readUnits(page)).toEqual(["[Group 1]"]);

      await page.keyboard.press("ControlOrMeta+Shift+g");

      expect(await readNest(page)).toEqual(["Card/B", "Card/Buttons/C", "Card/Buttons/D", "A", "E"]);
      expect(await readUnits(page)).toEqual(["A", "E"]);

      await page.keyboard.press("ControlOrMeta+z");
      await page.keyboard.press("ControlOrMeta+z");

      expect(await readNest(page)).toEqual(["A", "Card/B", "Card/Buttons/C", "Card/Buttons/D", "E"]);
      expect(await readUnits(page)).toEqual(["A", "E"]);
      expect(await readSteps(page)).toBe(1);

      await page.keyboard.press("ControlOrMeta+Shift+z");

      expect(await readUnits(page)).toEqual(["[Group 1]"]);
    });

    test("from the menu of the canvas, the Edit menu and the menu of the layers", async ({ page }) => {
      const place = await canvasToWindow(page, { x: 100, y: 220 });

      await page.mouse.click(place.x, place.y, { button: "right" });
      await page.getByRole("menuitem", { name: /^Ungroup/ }).click();

      expect(await readNest(page)).toEqual(["A", "B", "Buttons/C", "Buttons/D", "E"]);

      await page.getByRole("button", { name: "Edit", exact: true }).click();
      await page.getByRole("menuitem", { name: /^Group/ }).click();

      expect(await readNest(page)).toEqual(["A", "Group 1/B", "Group 1/Buttons/C", "Group 1/Buttons/D", "E"]);

      await groupRow(page, "Group 1").click({ button: "right" });
      await page.getByRole("menuitem", { name: /^Ungroup/ }).click();

      expect(await readNest(page)).toEqual(["A", "B", "Buttons/C", "Buttons/D", "E"]);
    });

    test("in one place of the properties, over what arranges them, whether they are grouped or not, and by a double click once", async ({ page }) => {
      const properties = page.getByRole("complementary", { name: "Properties" });
      const readHeads = async (): Promise<Array<string>> => (await properties.getByRole("heading", { level: 3 }).allTextContents()).slice(0, 2);

      await layer(page, "A").click();
      await layer(page, "E").click({ modifiers: ["ControlOrMeta"] });

      expect(await readHeads()).toEqual(["Together", "Arrange"]);

      const place = await properties.getByRole("heading", { name: "Together" }).boundingBox();

      await properties.getByRole("button", { name: "Group", exact: true }).dblclick();

      expect(await readHeads()).toEqual(["Group", "Arrange"]);
      expect(await properties.getByRole("heading", { name: "Group" }).boundingBox()).toMatchObject({ x: place?.x, y: place?.y });
      expect((await readNest(page)).filter(name => name.startsWith("Group 1/"))).toEqual(["Group 1/A", "Group 1/E"]);

      await properties.getByRole("button", { name: "Ungroup" }).dblclick();

      expect(await readHeads()).toEqual(["Together", "Arrange"]);
      expect((await readNest(page)).filter(name => name.startsWith("Group 1/"))).toEqual([]);
    });

    test("from the properties, which have its name, and are of all that is in it", async ({ page }) => {
      await clickCanvas(page, { x: 100, y: 220 });

      await expect(property(page, "Name")).toHaveValue("Card");
      await expect(property(page, "Position X")).toHaveValue("80");
      await expect(property(page, "Size, width")).toHaveValue("160");

      await property(page, "Name").fill("Price & buttons");
      await page.keyboard.press("Enter");

      expect((await readNest(page))[1]).toBe("Price & buttons/B");

      await property(page, "Position X").fill("90");
      await page.keyboard.press("Enter");

      expect(await readPlaces(page)).toEqual(["A 20 200", "B 90 200", "C 150 200", "D 210 200", "E 260 200"]);

      await page.getByRole("complementary", { name: "Properties" }).getByRole("button", { name: "Ungroup" }).click();

      expect(await readNest(page)).toEqual(["A", "B", "Buttons/C", "Buttons/D", "E"]);
    });
  });

  test.describe("on the canvas", () => {
    test("are taken as one by a click, gone into with a double click, and left with Escape", async ({ page }) => {
      await clickCanvas(page, { x: 160, y: 220 });

      expect(await readUnits(page)).toEqual(["[Card]"]);

      await page.keyboard.press("Escape");

      expect(await readUnits(page)).toEqual([]);

      await doubleClick(page, 160);

      expect(await readUnits(page)).toEqual(["[Buttons]"]);

      await doubleClick(page, 160);

      expect(await readUnits(page)).toEqual(["C"]);

      // In the group that was gone into a click takes what is right in it.
      await clickCanvas(page, { x: 220, y: 220 });

      expect(await readUnits(page)).toEqual(["D"]);

      await clickCanvas(page, { x: 100, y: 220 });

      expect(await readUnits(page)).toEqual(["B"]);

      await clickCanvas(page, { x: 220, y: 220 });

      expect(await readUnits(page)).toEqual(["[Buttons]"]);

      await page.keyboard.press("Escape");

      expect(await readUnits(page)).toEqual(["[Card]"]);

      await page.keyboard.press("Escape");

      expect(await readUnits(page)).toEqual([]);
      expect(await readSteps(page)).toBe(1);
    });

    test("are gone into and left with Enter and Shift, and a TextDraw that is reached is edited with the next", async ({ page }) => {
      await clickCanvas(page, { x: 160, y: 220 });
      await page.keyboard.press("Enter");

      expect(await readUnits(page)).toEqual(["[Buttons]", "B"]);

      await page.keyboard.press("Shift+Enter");

      expect(await readUnits(page)).toEqual(["[Card]"]);
    });

    test("give a TextDraw at any depth to a click with Control or Command", async ({ page }) => {
      await clickCanvas(page, { x: 160, y: 220 }, { keys: ["ControlOrMeta"] });

      expect(await readUnits(page)).toEqual(["C"]);
    });

    test("are framed under the pointer as a click would take them", async ({ page }) => {
      const point = async (x: number): Promise<unknown> => {
        const place = await canvasToWindow(page, { x, y: 220 });

        await page.mouse.move(place.x, place.y);

        return page.evaluate("(() => { const { group, id } = window.__SATD__.hover.getState(); return group ?? id; })()");
      };

      expect(await point(160)).toBe("Card");
      expect(await point(40)).toBe("A");

      await doubleClick(page, 160);

      expect(await point(220)).toBe("Buttons");

      await page.keyboard.down("ControlOrMeta");

      expect(await point(222)).toBe("D");

      await page.keyboard.up("ControlOrMeta");
    });

    test("are selected by a marquee that touches anything of them", async ({ page }) => {
      await dragCanvas(page, { x: 5, y: 150 }, { x: 90, y: 230 });

      expect(await readUnits(page)).toEqual(["[Card]", "A"]);
    });

    test("are dragged, nudged, resized and mirrored as one", async ({ page }) => {
      await showUnits(page);
      await dragCanvas(page, { x: 100, y: 220 }, { x: 100, y: 320 });

      expect(await readUnits(page)).toEqual(["[Card]"]);
      expect(await readPlaces(page)).toEqual(["A 20 200", "B 80 300", "C 140 300", "D 200 300", "E 260 200"]);

      await page.keyboard.press("ArrowRight");

      expect((await readPlaces(page)).slice(1, 4)).toEqual(["B 81 300", "C 141 300", "D 201 300"]);

      await page.keyboard.press("ControlOrMeta+z");
      await dragCanvas(page, { x: 240, y: 320 }, { x: 320, y: 320 });

      // From 160 to 240 across, the left side staying where it is.
      expect((await readPlaces(page)).slice(1, 4)).toEqual(["B 80 300", "C 170 300", "D 260 300"]);

      await page.keyboard.press("ControlOrMeta+z");
      await page.keyboard.press("Shift+h");

      // A picture that is mirrored has its place at its other side.
      expect((await readPlaces(page)).slice(1, 4)).toEqual(["B 240 300", "C 180 300", "D 120 300"]);
    });

    test("are copied whole by a drag with Alt and by Duplicate, and deleted whole", async ({ page }) => {
      await clickCanvas(page, { x: 100, y: 220 });
      await dragCanvas(page, { x: 100, y: 220 }, { x: 100, y: 300 }, { keys: ["Alt"] });

      expect(await readNest(page)).toEqual(["A", "Card/B", "Card/Buttons/C", "Card/Buttons/D", "Card 2/B2", "Card 2/Buttons 2/C2", "Card 2/Buttons 2/D2", "E"]);
      expect(await readUnits(page)).toEqual(["[Card 2]"]);

      await page.keyboard.press("ControlOrMeta+d");

      expect(await readUnits(page)).toEqual(["[Card 3]"]);
      // The row that was begun goes on.
      expect((await readPlaces(page)).find(place => place.startsWith("B3"))).toBe("B3 80 360");

      await page.keyboard.press("Delete");
      await page.keyboard.press("ControlOrMeta+z");
      await page.keyboard.press("ControlOrMeta+z");
      await page.keyboard.press("ControlOrMeta+z");

      expect(await readNest(page)).toHaveLength(5);
    });

    test("go to another place in the order whole", async ({ page }) => {
      await clickCanvas(page, { x: 100, y: 220 });
      await page.keyboard.press("]");

      expect(await readNest(page)).toEqual(["A", "E", "Card/B", "Card/Buttons/C", "Card/Buttons/D"]);

      await page.keyboard.press("[");

      expect(await readNest(page)).toEqual(["Card/B", "Card/Buttons/C", "Card/Buttons/D", "A", "E"]);
    });
  });

  test.describe("in the layers", () => {
    test("fold and unfold with the arrow, and unfold around what is selected on the canvas", async ({ page }) => {
      expect(await readTree(page)).toEqual(["E", "Card", "A"]);

      await groupRow(page, "Card").locator("[data-row-action=fold]").click();

      expect(await readTree(page)).toEqual(["E", "Card", ".Buttons", ".B", "A"]);

      await clickCanvas(page, { x: 160, y: 220 }, { keys: ["ControlOrMeta"] });

      expect(await readTree(page)).toEqual(["E", "Card", ".Buttons", "..D", "..C", ".B", "A"]);
      await expect(layer(page, "C")).toHaveAttribute("aria-selected", "true");
      await expect(layer(page, "C")).toHaveAttribute("aria-level", "3");
      await expect(groupRow(page, "Buttons")).toHaveAttribute("aria-expanded", "true");
    });

    test("are gone through with the arrow keys as any tree", async ({ page }) => {
      await page.getByRole("tree", { name: "Layers" }).focus();
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");

      expect(await readUnits(page)).toEqual(["[Card]"]);

      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("ArrowRight");

      expect(await readUnits(page)).toEqual(["[Buttons]"]);

      await page.keyboard.press("ArrowLeft");
      await page.keyboard.press("ArrowLeft");

      expect(await readTree(page)).toEqual(["E", "Card", "A"]);

      await page.keyboard.press("F2");
      await page.keyboard.type("Window");
      await page.keyboard.press("Enter");

      expect(await readTree(page)).toEqual(["E", "Window", "A"]);
    });

    test("take a row that is dropped on them, and let one go that is dragged out", async ({ page }) => {
      const card = (await groupRow(page, "Card").boundingBox())!;

      await layer(page, "E").hover();
      await page.mouse.down();
      await page.mouse.move(card.x + 60, card.y + card.height / 2, { steps: 6 });
      await expect(page.locator("[data-drop-into]")).toBeVisible();
      await page.mouse.up();

      expect(await readNest(page)).toEqual(["A", "Card/B", "Card/Buttons/C", "Card/Buttons/D", "Card/E"]);
      expect(await readTree(page)).toEqual(["Card", ".E", ".Buttons", ".B", "A"]);

      const first = (await groupRow(page, "Card").boundingBox())!;

      await layer(page, "E").hover();
      await page.mouse.down();
      await page.mouse.move(first.x + 60, first.y + 1, { steps: 6 });
      await page.mouse.up();

      expect(await readNest(page)).toEqual(["A", "Card/B", "Card/Buttons/C", "Card/Buttons/D", "E"]);
    });

    test("lock and hide all that is in them", async ({ page }) => {
      await groupRow(page, "Card").hover();
      await groupRow(page, "Card").locator("[data-row-action=hide]").click();
      await expect(groupRow(page, "Card")).toHaveAccessibleName(/hidden/);

      expect(await page.evaluate("window.__SATD__.document.getState().hidden.size")).toBe(3);
      expect(await readSteps(page)).toBe(1);
    });

    test("show what is found in them, a group by its name as well", async ({ page }) => {
      await page.keyboard.press("ControlOrMeta+f");
      await page.keyboard.type("b");
      await expect(page.getByRole("treeitem")).toHaveCount(3);

      expect(await readTree(page)).toEqual(["Card", ".Buttons", ".B"]);
    });
  });

  test("are kept with the project over a reload", async ({ page }) => {
    await expect(page.getByText("Saved")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("status")).toBeVisible();

    expect(await readNest(page)).toEqual(["A", "Card/B", "Card/Buttons/C", "Card/Buttons/D", "E"]);
  });

  test("go through the clipboard to another project", async ({ page }) => {
    await clickCanvas(page, { x: 100, y: 220 });
    await page.keyboard.press("ControlOrMeta+c");
    await page.keyboard.press("ControlOrMeta+Alt+n");
    await beginEmpty(page);
    await expect(page.getByRole("tree", { name: "Layers" })).toBeHidden();
    await page.getByRole("application", { name: "Canvas" }).focus();
    await page.keyboard.press("ControlOrMeta+v");

    await expect.poll(async () => readNest(page)).toEqual(["Card/B", "Card/Buttons/C", "Card/Buttons/D"]);
  });
});
