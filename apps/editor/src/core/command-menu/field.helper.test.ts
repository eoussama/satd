import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { holdFocus, returnFocus } from "./field.helper.ts";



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

  it("should be nowhere when it was nowhere, or when what had it is gone", () => {
    holdFocus();
    input.focus();
    returnFocus();

    expect(document.activeElement).toBe(document.body);

    field.focus();
    holdFocus();
    input.focus();
    field.remove();
    returnFocus();

    expect(document.activeElement).toBe(document.body);
  });
});
