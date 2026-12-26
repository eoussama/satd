import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { isKeyboardWorked, watchKeyboard } from "../utils/keyboard.ts";
import { goToArea } from "./area.helper.ts";



/**
 * @description
 * Go from part to part, and read what has the focus after each step
 *
 * @param step - Which way
 * @param times - How many steps
 * @returns The ids of what had the focus
 */
function walk(step: 1 | -1, times: number): Array<string | undefined> {
  return Array.from({ length: times }, () => {
    goToArea(step);

    return document.activeElement?.id;
  });
}

describe("the parts of the editor", () => {
  let unwatch: () => void = () => {};

  beforeEach(() => {
    unwatch = watchKeyboard();
    document.body.innerHTML = `
      <header data-area="top-bar"><button id="menu"></button><button id="undo"></button></header>
      <aside data-area="layers"><button id="tab"></button><div data-area-start><input id="search"><div data-area-start><div id="list" tabindex="0"></div></div></div></aside>
      <main data-area="stage"><div id="canvas" data-slot="canvas" tabindex="0"></div></main>
      <aside data-area="properties"><button id="close"></button><div data-area-start><p>Nothing</p></div></aside>
      <div data-area="toasts"></div>`;
  });

  afterEach(() => {
    unwatch();
    document.body.replaceChildren();
  });

  it("should be started under its header where what it is about is not there, as a list in which nothing is found", () => {
    document.getElementById("list")?.remove();
    document.getElementById("undo")?.focus();

    expect(walk(1, 1)).toEqual(["search"]);
  });

  it("should be gone through in the order of the page and around, each from under its header, and an empty one passed over", () => {
    document.getElementById("undo")?.focus();

    expect(walk(1, 5)).toEqual(["list", "canvas", "close", "menu", "list"]);
    expect(walk(-1, 2)).toEqual(["menu", "close"]);
  });

  it("should be counted from the canvas while nothing has the focus, and show where the focus went", () => {
    expect(isKeyboardWorked()).toBe(false);
    expect(walk(1, 1)).toEqual(["close"]);
    expect(isKeyboardWorked()).toBe(true);
  });

  it("should be the dialog and the toasts alone while a dialog is open", () => {
    document.body.insertAdjacentHTML("beforeend", "<div data-slot='dialog-content' data-open><button id='save'></button></div>");
    document.getElementById("save")?.focus();

    expect(walk(1, 2)).toEqual(["save", "save"]);

    document.querySelector("[data-area=toasts]")!.innerHTML = "<div id='toast' tabindex='0'></div>";

    expect(walk(1, 2)).toEqual(["toast", "save"]);
  });

  it("should be left alone while a menu or a list of choices is open, and not while one is only kept on the page", () => {
    document.getElementById("menu")?.focus();

    for (const popup of ["<div role='menu' data-open></div>", "<div data-slot='select-content' data-open></div>"]) {
      document.body.insertAdjacentHTML("beforeend", popup);
      expect(walk(1, 1)).toEqual(["menu"]);
      document.body.lastElementChild?.removeAttribute("data-open");
    }

    expect(walk(1, 1)).toEqual(["list"]);
  });
});
