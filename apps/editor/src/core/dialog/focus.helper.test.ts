import { afterEach, describe, expect, it, vi } from "vitest";

import { findAskedFocus, findFirstFocus, isFocusFree, watchClosing } from "./focus.helper.ts";



describe("what a dialog gives the focus to first", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should be what is marked in the dialog that is open, and not in the one it takes the place of", () => {
    document.body.innerHTML = `
      <div data-slot="dialog-content" data-closed><button data-first-focus>Copy</button></div>
      <div data-slot="dialog-content" data-open><button>Close</button><textarea data-first-focus></textarea></div>
    `;

    expect(findFirstFocus()).toBe(document.querySelector("textarea"));
  });

  it("should be what is marked in what opens beside a field too", () => {
    document.body.innerHTML = "<div data-slot=\"popover-content\" data-open><button>None</button><button data-first-focus>3</button></div>";

    expect(findFirstFocus()).toBe(document.querySelector("[data-first-focus]"));
  });

  it("should be what is marked in the picker beside the toolbox", () => {
    document.body.innerHTML = "<div data-slot=\"tool-picker\" data-open><button>Close</button><input data-first-focus></div>";

    expect(findFirstFocus()).toBe(document.querySelector("input"));
  });

  it("should be left to the dialog when nothing is marked, or what is cannot have the focus", () => {
    expect(findFirstFocus()).toBe(true);

    document.body.innerHTML = "<div data-slot=\"dialog-content\" data-open><button data-first-focus disabled>Copy</button></div>";

    expect(findFirstFocus()).toBe(true);
  });
});

describe("what a dialog is asked to give the focus to", () => {
  it("should be what it is told, by itself, by a ref or once it is time, and what it finds where nothing is said", () => {
    const button = document.createElement("button");

    expect([findAskedFocus(undefined, ""), findAskedFocus(true, ""), findAskedFocus(false, "")]).toEqual([true, true, false]);
    expect([findAskedFocus({ current: button }, ""), findAskedFocus({ current: null }, "")]).toEqual([button, true]);
    expect([findAskedFocus(way => way === "touch" ? button : null, "touch"), findAskedFocus(() => null, ""), findAskedFocus(() => {}, "")]).toEqual([button, true, false]);
  });
});

describe("a dialog that closes", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should have the focus to give on until something else took it", () => {
    document.body.innerHTML = "<div role=\"dialog\"><button>Copy</button></div><button>Other</button>";

    const [dialog, other] = Array.from(document.body.children) as [HTMLElement, HTMLElement];

    expect(isFocusFree(dialog)).toBe(true);
    dialog.querySelector("button")?.focus();
    expect(isFocusFree(dialog)).toBe(true);
    other.focus();
    expect(isFocusFree(dialog)).toBe(false);
    expect(isFocusFree(null)).toBe(false);
    other.blur();
    expect(isFocusFree(null)).toBe(true);
  });

  it("should be heard of once it says that it closes, and once only", async () => {
    const dialog = document.createElement("div");
    const onClose = vi.fn();

    document.body.append(dialog);
    watchClosing(dialog, onClose);
    dialog.toggleAttribute("data-starting-style", true);
    await vi.waitFor(() => expect(onClose).not.toHaveBeenCalled());
    dialog.toggleAttribute("data-closed", true);
    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    dialog.toggleAttribute("data-closed", false);
    dialog.toggleAttribute("data-closed", true);
    await Promise.resolve();
    expect(onClose).toHaveBeenCalledOnce();
  });
});
