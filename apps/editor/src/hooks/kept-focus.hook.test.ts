import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { watchKeyboard, workKeyboard } from "../core/utils/keyboard.ts";
import { useKeptFocus } from "./kept-focus.hook.ts";



/**
 * @description
 * Take the button that has the focus off the page, and let the page notice
 *
 * @returns The id of what has the focus then, which is empty for the page itself
 */
async function lose(): Promise<string | undefined> {
  document.getElementById("undo")?.focus();
  document.getElementById("undo")?.remove();
  await new Promise(resolve => setTimeout(resolve));

  return document.activeElement?.id;
}

describe("the focus the editor keeps", () => {
  let unwatch: () => void = () => {};

  beforeEach(() => {
    unwatch = watchKeyboard();
    workKeyboard();
    document.body.innerHTML = "<header data-area='top-bar'><button id='undo'></button><button id='redo'></button></header>";
  });

  afterEach(() => {
    unwatch();
    document.body.replaceChildren();
  });

  it("should go to what is in the place of what had it", async () => {
    renderHook(() => useKeptFocus());

    expect(await lose()).toBe("redo");
  });

  it("should be left alone once the editor is gone", async () => {
    renderHook(() => useKeptFocus()).unmount();

    expect(await lose()).toBe("");
  });
});
