import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { isKeyboardWorked, watchKeyboard } from "../utils/keyboard.ts";
import { goToDots, isInDots, retype, travel } from "./field.helper.ts";



let field: HTMLTextAreaElement;
let row: HTMLElement;

describe("the field the words are selected in", () => {
  beforeEach(() => {
    field = document.body.appendChild(document.createElement("textarea"));
    row = document.body.appendChild(document.createElement("div"));
    row.dataset.slot = "color-dots";
    row.innerHTML = "<button>Own</button><button>Red</button>";
    field.value = "one two three";
    field.focus();
    field.setSelectionRange(4, 7);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(document, "execCommand");
    field.remove();
    row.remove();
  });

  it("should hold the other text after one change, which has the words in it, with the same words selected", () => {
    const typed: Array<readonly [start: number, end: number, text: string]> = [];

    Object.assign(document, {
      execCommand: (_: string, __: boolean, text: string) => {
        typed.push([field.selectionStart, field.selectionEnd, text]);
        field.setRangeText(text, field.selectionStart, field.selectionEnd, "end");

        return true;
      },
    });

    retype(field, "one ~y~two ~w~three", 7, 10);

    // An undo of the browser selects what was typed over: the words, and the blank behind them.
    expect(typed).toEqual([[4, 8, "~y~two ~w~"]]);
    expect(field.value).toBe("one ~y~two ~w~three");
    expect([field.selectionStart, field.selectionEnd]).toEqual([7, 10]);
  });

  it("should type over a code whole, for none to be selected by half after an undo", () => {
    const typed: Array<string> = [];

    Object.assign(document, {
      execCommand: (_: string, __: boolean, text: string) => {
        typed.push(`${field.value.slice(field.selectionStart, field.selectionEnd)} > ${text}`);
        field.setRangeText(text, field.selectionStart, field.selectionEnd, "end");

        return true;
      },
    });

    field.value = "one ~y~~h~two ~w~three";
    field.setSelectionRange(10, 13);
    retype(field, "one ~g~two ~b~three", 7, 10);
    expect(typed).toEqual(["~y~~h~two ~w~ > ~g~two ~b~"]);
    expect(field.value).toBe("one ~g~two ~b~three");
  });

  it("should be told of by the field as if it were typed", () => {
    const heard = vi.fn();

    field.addEventListener("input", heard);
    retype(field, "one ~y~two ~w~three", 7, 10);
    expect(heard).toHaveBeenCalledOnce();

    retype(field, field.value, 7, 10);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("should have the focus only for as long as it takes where a dot has it", () => {
    const [, red] = row.querySelectorAll("button");

    red!.focus();
    retype(field, "one ~r~two ~w~three", 7, 10);
    expect(field.value).toBe("one ~r~two ~w~three");
    expect(document.activeElement).toBe(red);
  });

  it("should take back what was typed in it, and leave that to the document where nothing was", () => {
    const run = vi.fn(() => true);
    const undo = vi.spyOn(useDocumentStore.getState(), "undo").mockImplementation(() => {});

    useDocumentStore.getState().change("Add", document => ({ ...document }));
    Object.assign(document, { execCommand: run });
    travel(field, false);
    travel(field, true);
    expect(run.mock.calls).toEqual([["undo"], ["redo"]]);

    field.dataset.settled = "";
    travel(field, false);
    expect(run).toHaveBeenCalledTimes(2);
    expect(undo).toHaveBeenCalledOnce();
  });

  it("should not take the focus back from where an undo put it", () => {
    const other = document.body.appendChild(document.createElement("button"));

    Object.assign(document, { execCommand: () => other.focus() });
    row.querySelector("button")!.focus();
    travel(field, false);
    expect(document.activeElement).toBe(other);
    other.remove();
  });
});

describe("the way to the row", () => {
  it("should lead to the dot that is on, or to the first, and be one of the keys", () => {
    const stop = watchKeyboard();
    const place = document.body.appendChild(document.createElement("div"));

    place.innerHTML = "<div data-slot=\"color-dots\"><button>Own</button><button>Red</button></div>";

    const [own, red] = place.querySelectorAll("button");

    goToDots(place);
    expect(document.activeElement).toBe(own);
    expect(isKeyboardWorked()).toBe(true);
    expect(isInDots(own!)).toBe(true);
    expect(isInDots(place)).toBe(false);
    expect(isInDots(null)).toBe(false);

    red!.setAttribute("aria-pressed", "true");
    goToDots(place);
    expect(document.activeElement).toBe(red);
    expect(() => goToDots(null)).not.toThrow();
    place.remove();
    stop();
  });
});
