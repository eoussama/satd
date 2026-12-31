import { afterEach, describe, expect, it, vi } from "vitest";
import { pressAhead } from "../../test/keys.ts";
import { holdKey, isPicked, isPickerKey, playKeys } from "./ahead.helper.ts";



/**
 * @description
 * Make a key press as the browser tells of one
 *
 * @param key - The key
 * @param more - What else there is to it
 * @returns The key press
 */
function press(key: string, more: KeyboardEventInit = {}): KeyboardEvent {
  return new KeyboardEvent("keydown", { key, code: key, ...more });
}

describe("the keys that come before what they are for is there", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  });

  it("should be held where they are for more than the text, and be the field's where they are not", () => {
    expect(holdKey(press("ArrowDown"), [], true)).toEqual([{ key: "ArrowDown", code: "ArrowDown", shiftKey: false, repeat: false }]);
    expect(holdKey(press("a"), [], false)).toBeNull();
    expect(holdKey(press("ArrowUp", { shiftKey: true, repeat: true }), pressAhead("ArrowDown"), true)?.at(-1)).toEqual({ key: "ArrowUp", code: "ArrowUp", shiftKey: true, repeat: true });
  });

  it("should all be held once one of them picked something, but for Escape, a shortcut and what is held with others", () => {
    const keys = pressAhead("ArrowDown", "Enter");

    expect(isPicked(keys)).toBe(true);
    expect(isPicked(pressAhead("ArrowDown"))).toBe(false);
    expect(holdKey(press("b"), keys, false)).toHaveLength(3);

    for (const [key, more] of [["Escape"], ["Shift"], ["k", { ctrlKey: true }], ["k", { metaKey: true }], ["k", { altKey: true }]] as const) {
      expect(holdKey(press(key, more), keys, true)).toBeNull();
    }
  });

  it("should be those of a picker from the arrow down on, and Enter where something is typed", () => {
    expect(isPickerKey("ArrowDown", "", [])).toBe(true);
    expect(isPickerKey("ArrowUp", "", [])).toBe(false);
    expect(isPickerKey("Enter", " ", [])).toBe(false);
    expect(isPickerKey("Enter", "s", [])).toBe(true);
    expect(isPickerKey(" ", "s", [])).toBe(false);

    for (const key of ["ArrowUp", "ArrowRight", "End", "Enter", " "]) {
      expect(isPickerKey(key, "", pressAhead("ArrowDown"))).toBe(true);
    }

    expect(isPickerKey("a", "", pressAhead("ArrowDown"))).toBe(false);
  });

  it("should be pressed in their order, each on what the one before gave the focus to, and all of them before the next frame", async () => {
    vi.stubGlobal("requestAnimationFrame", () => 0);
    document.body.innerHTML = "<input><button>First</button><button>Second</button>";

    const [field, first, second] = Array.from(document.body.children) as Array<HTMLElement>;
    const heard: Array<string> = [];

    // Something that closes gives the focus on right after the key, and not with it.
    field?.addEventListener("keydown", () => first?.focus());
    first?.addEventListener("click", () => queueMicrotask(() => second?.focus()));

    for (const type of ["keydown", "click", "keyup"]) {
      document.body.addEventListener(type, event => heard.push(`${type} ${(event.target as Element).textContent}`));
    }

    field?.focus();
    await playKeys(pressAhead("ArrowDown", "Enter", "b"));
    expect(heard).toEqual(["keydown ", "keyup First", "keydown First", "click First", "keyup First", "keydown Second", "keyup Second"]);
  });

  it("should press no button whose key something else took", async () => {
    document.body.innerHTML = "<button>First</button>";

    const button = document.querySelector("button");
    const onClick = vi.fn();

    button?.addEventListener("click", onClick);
    button?.addEventListener("keydown", event => event.preventDefault());
    button?.focus();
    await playKeys(pressAhead("Enter"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("should be typed in the field that has the focus by then", async () => {
    document.body.innerHTML = "<input value=\"a\">";

    const field = document.querySelector("input");
    const onInput = vi.fn();

    field?.addEventListener("input", onInput);
    field?.focus();
    field?.setSelectionRange(1, 1);
    await playKeys(pressAhead("b", "ArrowLeft", "c"));
    expect(field?.value).toBe("abc");
    expect(onInput).toHaveBeenCalledTimes(2);
  });
});
