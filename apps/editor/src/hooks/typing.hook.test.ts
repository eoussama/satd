import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useTyping } from "./typing.hook.ts";



/**
 * @description
 * Type a space of another kind at the start of a new field of the page
 *
 * @returns What the field holds after it, and whether the browser was kept from typing it itself
 */
function typeSpace(): readonly [value: string, isKept: boolean] {
  const field = document.createElement("input");
  const event = new InputEvent("beforeinput", { bubbles: true, cancelable: true, inputType: "insertText", data: "\u00A0" });

  document.body.append(field);
  field.focus();
  field.dispatchEvent(event);

  return [field.value, event.defaultPrevented];
}

describe("the typing hook", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should have what comes into any field be what is meant by it, for as long as the editor is there", () => {
    const { unmount } = renderHook(() => useTyping());

    expect(typeSpace()).toEqual([" ", true]);

    unmount();

    expect(typeSpace()).toEqual(["", false]);
  });
});
