import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pressAhead } from "../../test/keys.ts";
import { holdKey, holdShortcuts, isGivingUp, isPicked, isPickerKey, playKeys, showWithKeys } from "./ahead.helper.ts";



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
    expect(holdKey(press("ArrowDown"), [], true)).toEqual(pressAhead("ArrowDown"));
    expect(holdKey(press("a"), [], false)).toBeNull();
    expect(holdKey(press("ArrowUp", { shiftKey: true, repeat: true }), pressAhead("ArrowDown"), true)?.at(-1)).toMatchObject({ key: "ArrowUp", code: "ArrowUp", shiftKey: true, repeat: true });
  });

  it("should all be held once one of them picked something, but for what is the browser's and what is held with others", () => {
    const keys = pressAhead("ArrowDown", "Enter");
    const stop = holdShortcuts(({ key }) => key === "d" || key === "F2");

    expect(isPicked(keys)).toBe(true);
    expect(isPicked(pressAhead("ArrowDown"))).toBe(false);
    expect(holdKey(press("b"), keys, false)).toHaveLength(3);

    // A shortcut of the editor waits for its turn as well: it would do its work on something else, ahead of the others.
    expect(holdKey(press("d", { ctrlKey: true }), keys, false)?.at(-1)).toMatchObject({ key: "d", ctrlKey: true });
    expect(holdKey(press("F2"), keys, false)).toHaveLength(3);

    for (const [key, more] of [["Shift"], ["F5"], ["k", { ctrlKey: true }], ["k", { metaKey: true }], ["k", { altKey: true }]] as const) {
      expect(holdKey(press(key, more), keys, true)).toBeNull();
    }

    stop();
    expect(holdKey(press("d", { ctrlKey: true }), keys, false)).toBeNull();
  });

  it("should be held where AltGr or Option types them, as the tilde of a line break on many keyboards", () => {
    const keys = pressAhead("Enter");

    expect(holdKey(press("~", { ctrlKey: true, altKey: true, code: "BracketRight" }), keys, false)).toHaveLength(2);
    expect(holdKey(press("l", { altKey: true, code: "KeyL" }), keys, false)).toBeNull();
    vi.spyOn(window.navigator, "platform", "get").mockReturnValue("MacIntel");
    expect(holdKey(press("@", { altKey: true, code: "KeyL" }), keys, false)).toHaveLength(2);
    vi.restoreAllMocks();
  });

  it("should be given up on with Escape, for which it takes two once something was picked: the first is for what came of that", () => {
    expect(isGivingUp("Escape", [])).toBe(true);
    expect(isGivingUp("Escape", pressAhead("ArrowDown"))).toBe(true);
    expect(isGivingUp("b", [])).toBe(false);

    const held = holdKey(press("Escape"), pressAhead("Enter", "a"), false) ?? [];

    expect(held.map(({ key }) => key)).toEqual(["Enter", "a", "Escape"]);
    expect(isGivingUp("Escape", held)).toBe(true);
    expect(holdKey(press("Escape"), held, false)).toBeNull();
    expect(isGivingUp("Escape", [...held, ...pressAhead("b")])).toBe(false);
  });

  it("should be those of a picker from the arrow down on, or from Enter where something is typed, but for a letter, which begins another search", () => {
    expect(isPickerKey(press("ArrowDown"), "", [])).toBe(true);
    expect(isPickerKey(press("ArrowUp"), "", [])).toBe(false);
    expect(isPickerKey(press("Enter"), " ", [])).toBe(false);
    expect(isPickerKey(press("Enter"), "s", [])).toBe(true);
    expect(isPickerKey(press("Enter", { ctrlKey: true }), "s", [])).toBe(false);
    expect(isPickerKey(press(" "), "s", [])).toBe(false);

    for (const key of ["ArrowUp", "End", "Enter", " ", "Tab"]) {
      expect(isPickerKey(press(key), "", pressAhead("ArrowDown"))).toBe(true);
    }

    for (const key of ["a", "Backspace", "Delete"]) {
      expect(isPickerKey(press(key), "", pressAhead("ArrowDown"))).toBe(false);
    }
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
    await playKeys(pressAhead("Tab").map(key => ({ ...key, key: "Unidentified", shiftKey: true })));
    expect(document.activeElement?.textContent).toBe("First");
  });

  it("should go on with the Tab key from what is no stop of it, and select what the field it comes to holds", async () => {
    document.body.innerHTML = "<button>First</button><div tabindex=\"-1\"></div><input value=\"12\">";
    document.querySelector("div")?.focus();
    await playKeys(pressAhead("Tab", "3"));
    expect(document.querySelector("input")?.value).toBe("3");
  });

  it("should press a button once for a space bar that is held too long", async () => {
    document.body.innerHTML = "<button>First</button>";

    const button = document.querySelector("button");
    const onClick = vi.fn();

    button?.addEventListener("click", onClick);
    button?.focus();
    await playKeys(pressAhead(" ", " ", " ").map((key, index) => ({ ...key, repeat: index > 0 })));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("should be typed in the field that has the focus by then", async () => {
    document.body.innerHTML = "<input value=\"a\">";

    const field = document.querySelector("input");
    const onInput = vi.fn();

    field?.addEventListener("input", onInput);
    field?.focus();
    field?.setSelectionRange(1, 1);
    await playKeys(pressAhead("b", "ArrowLeft", "c"));
    expect(field?.value).toBe("acb");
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
   * Ask for a field that is on its way, which a press on anything but a button gives up on
   *
   * @returns What lets it arrive, or tells that it cannot be had, and settles once it was shown or not
   */
  function ask(): (label: string | null) => Promise<void> {
    let arrive: (label: string | null) => void = () => {};
    const shown = showWithKeys(new Promise<string | null>(resolve => void (arrive = resolve)), (label) => {
      document.body.innerHTML = `<input aria-label="${label}">`;
      document.querySelector("input")?.focus();
    }, { isElsewhere: ({ target }) => !(target instanceof HTMLButtonElement) });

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

  it("should be given up on with a press of the pointer, which goes on with something else, and have every key after that", async () => {
    const arrive = ask();

    const button = document.body.appendChild(document.createElement("button"));

    hit("1");
    document.body.dispatchEvent(new MouseEvent("pointerdown", { button: 2, bubbles: true }));
    button.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    hit("2");
    expect(onKey).not.toHaveBeenCalled();
    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    hit("b");
    expect(onKey.mock.lastCall?.[0].key).toBe("b");
    await arrive("Columns");
    expect(document.querySelector("input")).toBeNull();
  });

  it("should have only the keys that are for it where it has its place already, and from the first of them on all", async () => {
    let arrive: (label: string) => void = () => {};
    const onShow = vi.fn();
    const shown = showWithKeys(new Promise<string>(resolve => void (arrive = resolve)), onShow, { isForIt: ({ key }) => key === "Enter" });

    document.body.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true }));
    hit("Escape");
    hit("b");
    hit("Enter");
    hit("b");
    expect(onKey.mock.calls.map(([{ key }]) => key)).toEqual(["Escape", "b"]);
    arrive("Color");
    await shown;
    expect(onShow).toHaveBeenCalledWith("Color");
    expect(onKey.mock.calls.map(([{ key }]) => key)).toEqual(["Escape", "b", "Enter", "b"]);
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
