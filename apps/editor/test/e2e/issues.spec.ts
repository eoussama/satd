import { expect, test } from "@playwright/test";

import { addTextDraw, layer, property, readSelection } from "./helpers/document.helper.ts";



test.describe("the issues", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("status")).toBeVisible();
  });

  test("are none for a new document, which the status bar says", async ({ page }) => {
    await expect(page.getByRole("contentinfo").getByRole("button", { name: "No issues" })).toBeVisible();
  });

  test("appear a moment after something is wrong, are listed with what is wrong, and go once it is fixed", async ({ page }) => {
    const count = page.getByRole("contentinfo").getByRole("button", { name: /issue/ });

    await addTextDraw(page, "Text");
    await property(page, "Text").fill("");

    await expect(count).toHaveText("1 issue");

    await count.click();

    const issues = page.getByRole("list", { name: "Issues" });

    await expect(page.getByRole("tab", { name: /Issues/ })).toHaveAttribute("aria-selected", "true");
    await expect(issues.getByRole("button")).toHaveCount(1);
    await expect(issues.getByRole("button")).toContainText("TextDraw1");
    await expect(issues.getByRole("button")).toContainText("The text is empty");
    await expect(issues.getByRole("button")).toHaveAttribute("data-severity", "error");

    await property(page, "Text").fill("Score");

    await expect(count).toHaveText("No issues");
    await expect(page.getByText("The game takes the document as it is.")).toBeVisible();
  });

  test("mark the row of the TextDraw they are with in the list of layers", async ({ page }) => {
    await addTextDraw(page, "Text");
    await addTextDraw(page, "Sprite");

    await expect(layer(page, "TextDraw2").locator("[data-severity]")).toHaveCount(0);

    await property(page, "Text").fill("no colon");

    await expect(layer(page, "TextDraw2").locator("[data-severity]")).toHaveAttribute("data-severity", "error");
    await expect(layer(page, "TextDraw1").locator("[data-severity]")).toHaveCount(0);
  });

  test("select the TextDraw of the issue that is clicked, whose properties show where to fix it", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Text").fill("*hidden");
    await addTextDraw(page, "Box");

    expect(await readSelection(page)).toEqual(["TextDraw2"]);

    await page.getByRole("contentinfo").getByRole("button", { name: "1 issue" }).click();
    await page.getByRole("list", { name: "Issues" }).getByRole("button").click();

    expect(await readSelection(page)).toEqual(["TextDraw1"]);
    await expect(property(page, "Text")).toHaveValue("*hidden");
  });

  test("are shown from the mark of a row too, and the layers again from their tab", async ({ page }) => {
    await addTextDraw(page, "Text");
    await property(page, "Text").fill("");
    await layer(page, "TextDraw1").getByRole("button", { name: "Show the issues of TextDraw1" }).click();

    await expect(page.getByRole("list", { name: "Issues" })).toBeVisible();

    await page.getByRole("tab", { name: "Layers" }).click();

    await expect(page.getByRole("listbox", { name: "Layers" })).toBeVisible();
  });

  test("open the layers panel when it is collapsed", async ({ page }) => {
    await page.keyboard.press("ControlOrMeta+Shift+1");
    await expect(page.getByRole("complementary", { name: "Layers" })).toBeHidden();

    await page.getByRole("contentinfo").getByRole("button", { name: "No issues" }).click();

    await expect(page.getByRole("complementary", { name: "Layers" })).toBeVisible();
    await expect(page.getByText("The game takes the document as it is.")).toBeVisible();
  });

  test("come back when the fix is undone", async ({ page }) => {
    const count = page.getByRole("contentinfo").getByRole("button", { name: /issue/ });
    const screen = page.getByRole("img", { name: "Game screen" });

    // What is typed in one stay in the field is one step, so the field is left between the mistake and its fix.
    await addTextDraw(page, "Text");
    await property(page, "Text").fill("{FF0000}Red");
    await screen.click();

    await expect(count).toHaveText("1 issue");

    await property(page, "Text").fill("~r~Red");
    await screen.click();

    await expect(count).toHaveText("No issues");

    await page.keyboard.press("ControlOrMeta+z");

    await expect(count).toHaveText("1 issue");
    await expect(property(page, "Text")).toHaveValue("{FF0000}Red");
  });
});
