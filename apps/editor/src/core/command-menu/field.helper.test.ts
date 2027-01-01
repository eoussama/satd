import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { RESET_SETTINGS_QUESTION } from "../consts/question.const.ts";
import { EAnswer } from "../enums/answer.enum.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { EDialog } from "../enums/dialog.enum.ts";
import { isKeyboardWorked, workKeyboard } from "../utils/keyboard.ts";
import { awaitFocus, findLastFocus, holdFocus, returnFocus, takeTyped } from "./field.helper.ts";



/**
 * @description
 * Put something in the page
 *
 * @param html - What to put
 * @returns The first element of it
 */
function put(html: string): HTMLElement {
  document.body.insertAdjacentHTML("beforeend", html);

  return document.body.lastElementChild as HTMLElement;
}

describe("the focus while the command menu is open", () => {
  const heard = vi.fn();
  let field: HTMLElement;
  let input: HTMLElement;

  beforeEach(() => {
    heard.mockClear();
    field = put("<input value='12'>");
    input = put("<div data-command-menu><input></div>").querySelector("input") as HTMLElement;
    field.addEventListener("focusout", () => heard("out"));
    field.addEventListener("focusin", () => heard("in"));
  });

  afterEach(() => {
    document.body.replaceChildren();
    workKeyboard(false);
  });

  it("should leave a field without telling it, and be back in it without telling it either", () => {
    field.focus();
    heard.mockClear();
    holdFocus();
    input.focus();
    returnFocus();

    expect(document.activeElement).toBe(field);
    expect(heard).not.toHaveBeenCalled();
  });

  it("should go back to the canvas from a text that was typed there, which ends as the menu has the focus", () => {
    const canvas = put("<main data-slot='canvas' tabindex='0'><textarea></textarea></main>");
    const text = canvas.querySelector("textarea");

    text?.addEventListener("blur", () => text.remove());
    text?.focus();
    holdFocus();
    input.focus();
    returnFocus();

    expect(document.activeElement).toBe(canvas);
  });

  it("should tell the field again of everything after that", () => {
    field.focus();
    holdFocus();
    input.focus();
    returnFocus();
    heard.mockClear();
    field.blur();

    expect(heard).toHaveBeenCalledWith("out");
  });

  it("should tell the field that it was left when the focus is somewhere else by then", () => {
    const other = put("<button>Other</button>");

    field.focus();
    holdFocus();
    input.focus();
    heard.mockClear();
    other.focus();
    returnFocus();

    expect(document.activeElement).toBe(other);
    expect(heard).toHaveBeenCalledTimes(1);
    expect(heard).toHaveBeenCalledWith("out");
  });

  it("should not go back where something that opened is about to have it", () => {
    field.focus();
    holdFocus();
    input.focus();
    useDialogStore.getState().openSettings();
    returnFocus();

    expect(document.activeElement).not.toBe(field);
    expect(heard).toHaveBeenLastCalledWith("out");

    useDialogStore.getState().closeSettings();
    field.focus();
    holdFocus();
    input.focus();
    usePropertiesStore.getState().ask(EAsk.TEXT);
    returnFocus();

    expect(document.activeElement).not.toBe(field);
  });

  it("should go back into the dialog the menu was opened over while that goes on, and not into one that is closing", () => {
    const dialog = put("<div role='dialog' data-open><input></div>");
    const inside = dialog.querySelector("input");

    useDialogStore.getState().openSettings();
    inside?.focus();
    holdFocus();
    input.focus();
    returnFocus();

    expect(document.activeElement).toBe(inside);

    holdFocus();
    input.focus();
    dialog.removeAttribute("data-open");
    returnFocus();

    expect(document.activeElement).not.toBe(inside);
  });

  it("should go back to a button, which is told of it as ever", () => {
    const button = put("<button>One</button>");

    button.focus();
    holdFocus();
    input.focus();
    returnFocus();

    expect(document.activeElement).toBe(button);
  });

  it("should be nowhere when it was nowhere", () => {
    holdFocus();
    input.focus();
    returnFocus();

    expect(document.activeElement).toBe(document.body);
  });

  it("should go to what is in the place of what had it once that is gone, and to the canvas where nothing is, for whoever works from the keyboard", () => {
    put("<div data-slot='canvas' tabindex='0'></div>");

    const panel = put("<div data-area='layers'><button>One</button><button>Two</button></div>");
    const [one, two] = panel.querySelectorAll("button");

    for (const [button, next] of [[one, two], [two, document.querySelector("[data-slot=canvas]")]] as const) {
      button?.focus();
      workKeyboard();
      holdFocus();
      input.focus();
      button?.remove();
      returnFocus();

      expect(document.activeElement).toBe(next);
    }
  });

  it("should be nowhere where what had it is gone after a press of the pointer", () => {
    put("<div data-slot='canvas' tabindex='0'></div>");

    const button = put("<div data-area='layers'><button>One</button></div>").querySelector("button");

    button?.focus();
    workKeyboard(false);
    holdFocus();
    input.focus();
    button?.remove();
    returnFocus();

    expect(document.activeElement).toBe(document.body);
  });

  it("should be there the way it was, by a press or by a key, whatever went through the menu", () => {
    const button = put("<button>One</button>");

    for (const isWorked of [false, true]) {
      button.focus();
      workKeyboard(isWorked);
      holdFocus();
      input.focus();
      workKeyboard(!isWorked);
      returnFocus();

      expect(document.activeElement).toBe(button);
      expect(isKeyboardWorked()).toBe(isWorked);
    }
  });

  it("should stay in the field that is typed in as that is told it was left, for what it holds to be taken", () => {
    field.focus();
    heard.mockClear();
    takeTyped();

    expect(heard).toHaveBeenCalledExactlyOnceWith("out");
    expect(document.activeElement).toBe(field);
  });

  it("should have a field that waits under the menu take what it holds, and be back in it without telling it after that", () => {
    field.focus();
    holdFocus();
    input.focus();
    heard.mockClear();
    takeTyped();

    expect(heard).toHaveBeenCalledExactlyOnceWith("out");

    returnFocus();

    expect(document.activeElement).toBe(field);
    expect(heard).toHaveBeenCalledOnce();
  });

  it("should tell nothing to the field of the menu, nor to what is no field", () => {
    const button = put("<button>One</button>");

    [input, button].forEach(element => element.addEventListener("focusout", () => heard("out")));

    for (const element of [input, button]) {
      element.focus();
      heard.mockClear();
      takeTyped();

      expect(heard).not.toHaveBeenCalled();
    }
  });

  describe("in a dialog that was opened from it", () => {
    let dialog: HTMLElement;

    /**
     * @description
     * Open something from the menu, with the focus in it once the menu is gone, and close it, with the focus in it still while it fades
     *
     * @param open - Opens it
     * @param close - Closes it
     */
    function goThrough(open: () => void, close: () => void): void {
      holdFocus();
      input.focus();
      open();
      returnFocus();
      dialog.querySelector("button")?.focus();
      close();
    }

    beforeEach(() => {
      dialog = put("<div role='dialog'><button>Buy</button></div>");
    });

    afterEach(() => {
      useDialogStore.setState({ customs: false, dialog: null, menu: false, preview: false, question: null, settings: false });
      findLastFocus();
    });

    it.each([
      ["the preview", () => useDialogStore.getState().openPreview(), () => useDialogStore.getState().closePreview()],
      ["the settings", () => useDialogStore.getState().openSettings(), () => useDialogStore.getState().closeSettings()],
      ["the custom models", () => useDialogStore.getState().openCustoms(), () => useDialogStore.getState().closeCustoms()],
      ["an export", () => useDialogStore.getState().openDialog(EDialog.EXPORT_PAWN), () => useDialogStore.getState().closeDialog()],
      ["a question", () => void useDialogStore.getState().ask(RESET_SETTINGS_QUESTION), () => useDialogStore.getState().answer(EAnswer.CANCEL)],
    ])("should be told to %s, once, as it goes", (_, open, close) => {
      field.focus();
      goThrough(open, close);

      expect(findLastFocus()).toBe(field);
      expect(findLastFocus()).toBe(true);
    });

    it("should wait for the last of several that were opened one from the other, and for a question that is asked over one", () => {
      field.focus();
      goThrough(() => useDialogStore.getState().openSettings(), () => void useDialogStore.getState().ask(RESET_SETTINGS_QUESTION));

      expect(findLastFocus()).toBe(true);

      useDialogStore.getState().answer(EAnswer.CANCEL);
      goThrough(() => useDialogStore.getState().openPreview(), () => useDialogStore.getState().closePreview());

      expect(findLastFocus()).toBe(field);
    });

    it("should be left to the dialog where what had it is gone, or it was opened otherwise", () => {
      expect(findLastFocus()).toBe(true);

      field.focus();
      goThrough(() => useDialogStore.getState().openPreview(), () => useDialogStore.getState().closePreview());
      field.remove();

      expect(findLastFocus()).toBe(true);
    });

    it("should go to what it was told of in place of what had it, once", () => {
      awaitFocus(field);

      expect(findLastFocus()).toBe(field);
      expect(findLastFocus()).toBe(true);
    });

    it("should stay with what was opened or gone to in the moment the dialog took to go", () => {
      const next = put("<div role='dialog' data-open><button>Next</button></div>").querySelector("button");
      const beside = put("<button>Beside</button>");

      field.focus();
      goThrough(() => useDialogStore.getState().openPreview(), () => useDialogStore.getState().closePreview());

      for (const gone of [next, input, beside]) {
        gone?.focus();

        expect(findLastFocus()).toBe(false);
      }
    });
  });
});
