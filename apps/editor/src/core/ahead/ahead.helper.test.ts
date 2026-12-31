import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pressAhead } from "../../test/keys.ts";
import { holdKey, isPicked, isPickerKey, playKeys, showWithKeys } from "./ahead.helper.ts";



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

  it("should all be held once one of them picked something, but for Escape, a shortcut, a function key and what is held with others", () => {
    const keys = pressAhead("ArrowDown", "Enter");

    expect(isPicked(keys)).toBe(true);
    expect(isPicked(pressAhead("ArrowDown"))).toBe(false);
    expect(holdKey(press("b"), keys, false)).toHaveLength(3);

    for (const [key, more] of [["Escape"], ["Shift"], ["F5"], ["k", { ctrlKey: true }], ["k", { metaKey: true }], ["k", { altKey: true }]] as const) {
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

  it("should go from one thing to the next with the Tab key, and no further than the last", async () => {
    document.body.innerHTML = "<button>First</button><button disabled>Not this one</button><button>Second</button>";
    document.querySelector("button")?.focus();
    await playKeys(pressAhead("Tab", "Tab"));
    expect(document.activeElement?.textContent).toBe("Second");
    await playKeys(pressAhead("Tab").map(key => ({ ...key, shiftKey: true })));
    expect(document.activeElement?.textContent).toBe("First");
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

describe("something that is on its way and takes the keys", () => {
  const onKey = vi.fn<(event: KeyboardEvent) => void>();

  /**
   * @description
   * Press a key on what has the focus
   *
   * @param key - The key
   */
  function hit(key: string): void {
    (document.activeElement ?? document.body).dispatchEvent(press(key, { bubbles: true, cancelable: true }));
  }

  /**
   * @description
   * Ask for a field that is on its way
   *
   * @returns What lets it arrive, or tells that it cannot be had, and settles once it was shown or not
   */
  function ask(): (label: string | null) => Promise<void> {
    let arrive: (label: string | null) => void = () => {};
    const shown = showWithKeys(new Promise<string | null>(resolve => void (arrive = resolve)), (label) => {
      document.body.innerHTML = `<input aria-label="${label}">`;
      document.querySelector("input")?.focus();
    });

    return async (label) => {
      arrive(label);
      await shown;
    };
  }

  beforeEach(() => {
    onKey.mockClear();
    document.addEventListener("keydown", onKey);
  });

  afterEach(() => {
    document.removeEventListener("keydown", onKey);
    document.body.replaceChildren();
  });

  it("should have those that are pressed until then, of which nothing else hears before", async () => {
    const arrive = ask();

    hit("1");
    hit("2");
    expect(onKey).not.toHaveBeenCalled();
    await arrive("Columns");
    expect(document.querySelector("input")?.value).toBe("12");
    hit("Enter");
    expect(onKey.mock.lastCall?.[0].key).toBe("Enter");
  });

  it("should be given up on with Escape, and not show anymore", async () => {
    const arrive = ask();

    hit("1");
    hit("Escape");
    expect(onKey).not.toHaveBeenCalled();
    hit("b");
    expect(onKey.mock.lastCall?.[0].key).toBe("b");
    await arrive("Columns");
    expect(document.querySelector("input")).toBeNull();
  });

  it("should leave a field that is typed in alone, and every key once it cannot be had", async () => {
    document.body.innerHTML = "<textarea></textarea>";

    const arrive = ask();

    document.querySelector("textarea")?.focus();
    hit("a");
    hit("Escape");
    expect(onKey).toHaveBeenCalledTimes(2);
    document.querySelector("textarea")?.blur();
    hit("b");
    await arrive(null);
    hit("c");
    expect(onKey.mock.calls.map(([{ key }]) => key)).toEqual(["a", "Escape", "c"]);
  });
});
