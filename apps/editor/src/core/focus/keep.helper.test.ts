import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { watchKeyboard, workKeyboard } from "../utils/keyboard.ts";
import { keepFocus } from "./keep.helper.ts";



/**
 * @description
 * Give the focus to something, do something to the page, and read what has the focus once the page has noticed
 *
 * @param id - The id of what has the focus first
 * @param change - What is done
 * @returns The id of what has it then, which is empty for the page itself
 */
async function lose(id: string, change: (element: HTMLElement) => void): Promise<string | undefined> {
  const element = document.getElementById(id)!;

  element.focus();
  change(element);
  await new Promise(resolve => setTimeout(resolve));

  return document.activeElement?.id;
}

describe("the focus of what goes away", () => {
  let stops: ReadonlyArray<() => void> = [];

  beforeEach(() => {
    document.body.innerHTML = `
      <main data-area="stage"><div id="canvas" data-slot="canvas" tabindex="0"></div></main>
      <aside data-area="layers">
        <ul>
          <li id="first"><button id="change"></button><button id="remove"></button><button id="add"></button></li>
          <li id="second"><button id="other"></button></li>
        </ul>
      </aside>
      <div data-slot="menu"><button id="item"></button></div>`;
    stops = [watchKeyboard(), keepFocus()];
    workKeyboard();
  });

  afterEach(() => {
    stops.forEach(stop => stop());
    document.body.replaceChildren();
  });

  it("should go to what comes after it in its row, and to what is before it where it was the last", async () => {
    expect(await lose("remove", element => element.remove())).toBe("add");
    expect(await lose("add", element => element.remove())).toBe("change");
  });

  it("should go to what came in its stead", async () => {
    expect(await lose("change", element => element.replaceWith(Object.assign(document.createElement("button"), { id: "changed" })))).toBe("changed");
  });

  it("should go to the next row where its own is gone, and to the canvas where nothing is left", async () => {
    expect(await lose("change", element => element.closest("li")?.remove())).toBe("other");
    expect(await lose("other", element => element.closest("aside")?.remove())).toBe("canvas");
  });

  it("should go to the canvas where a panel holds nothing anymore, and not to its header or its edge", async () => {
    document.querySelector("aside")!.innerHTML = `<button id="tab"></button><div data-area-start><div id="list" tabindex="0"></div></div><div id="edge" role="separator" tabindex="0"></div>`;

    expect(await lose("list", element => element.remove())).toBe("canvas");
    expect(await lose("tab", element => element.remove())).toBe("edge");
  });

  it("should go on from a button that is disabled or hidden", async () => {
    expect(await lose("remove", element => element.toggleAttribute("disabled", true))).toBe("add");
    expect(await lose("other", element => element.closest("li")?.toggleAttribute("hidden", true))).toBe("add");
  });

  it("should be left to what gives it back by itself, and to whatever has taken it", async () => {
    expect(await lose("item", element => element.remove())).toBe("");
    expect(await lose("change", (element) => {
      element.remove();
      document.getElementById("other")?.focus();
    })).toBe("other");
  });

  it("should go to what is in its place in a dialog too, where the dialog itself has taken it", async () => {
    document.body.insertAdjacentHTML("beforeend", "<div id='dialog' data-slot='dialog-content' tabindex='-1'><button id='reset'></button><button id='close'></button></div>");

    expect(await lose("reset", (element) => {
      element.remove();
      document.getElementById("dialog")?.focus();
    })).toBe("close");
  });

  it("should go to the dialog that is open, and not under it, from a toast beside it that is dismissed or left with the Tab key", async () => {
    document.body.insertAdjacentHTML("beforeend", `<div data-area="toasts"><div id="toast" tabindex="0"><button id="dismiss"></button></div></div><div data-slot="dialog-content" data-open><button id="start"></button><button id="end"></button></div>`);

    expect(await lose("dismiss", () => document.getElementById("toast")?.remove())).toBe("start");

    document.querySelector("[data-area=toasts]")!.innerHTML = "<button id=\"undo\"></button>";
    expect(await lose("undo", () => document.getElementById("add")?.focus())).toBe("start");
    // From within it the dialog sees to it by itself, and once it closes the focus is free.
    expect(await lose("end", () => document.getElementById("undo")?.focus())).toBe("undo");

    document.querySelector("[data-slot=dialog-content]")?.removeAttribute("data-open");
    expect(await lose("undo", () => document.getElementById("add")?.focus())).toBe("add");
    expect(await lose("undo", element => element.remove())).toBe("canvas");
  });

  it("should not be given to anything after a press of the pointer", async () => {
    window.dispatchEvent(new PointerEvent("pointerdown"));

    expect(await lose("change", element => element.remove())).toBe("");
  });
});
