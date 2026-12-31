import { afterEach, describe, expect, it } from "vitest";

import { useLayersStore } from "../../state/layers.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { findCanvas, holdsFocus, leaveField, returnsFocus } from "./focus.ts";



describe("the focus of a menu that closes", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should go back to what had it", () => {
    expect(returnsFocus()).toBe(true);

    document.body.appendChild(document.createElement("button")).focus();

    expect(returnsFocus()).toBe(true);
  });

  it("should stay with a field that has it, or that is about to", () => {
    usePropertiesStore.getState().ask(EAsk.TEXT);

    expect(returnsFocus()).toBe(false);

    usePropertiesStore.getState().answer();
    document.body.appendChild(document.createElement("textarea")).focus();

    expect(returnsFocus()).toBe(false);

    document.body.replaceChildren();
    useLayersStore.getState().rename("a");

    expect(returnsFocus()).toBe(false);
  });
});

describe("the focus of a field that is left with Escape", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should go to the canvas, whatever had it before", () => {
    document.body.innerHTML = "<div data-slot='canvas' tabindex='0'></div><button></button><input value='12'>";

    const field = document.querySelector("input")!;

    document.querySelector("button")?.focus();
    field.focus();
    leaveField(field);

    expect(findCanvas()).not.toBeNull();
    expect(document.activeElement).toBe(findCanvas());
  });

  it("should stay with a field of a dialog, with what it holds selected", () => {
    document.body.innerHTML = "<div data-slot='canvas' tabindex='0'></div><div role='dialog'><input value='12'></div>";

    const field = document.querySelector("input")!;

    field.focus();
    field.setSelectionRange(2, 2);
    leaveField(field);

    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 2]);
  });

  it("should go nowhere on a page without a canvas", () => {
    document.body.innerHTML = "<input>";

    const field = document.querySelector("input")!;

    field.focus();
    leaveField(field);

    expect(document.activeElement).toBe(document.body);
  });
});

describe("the focus in a part of the page", () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it("should be in it, or in what is open for something in it, wherever that stands", () => {
    document.body.innerHTML = "<div id='part'><input id='field'><button aria-expanded='true' aria-controls='picker'></button></div>"
      + "<div id='picker'><button id='choice' aria-expanded='true' aria-controls='list'></button></div><ul id='list'><li id='option' tabindex='-1'></li></ul><button id='other'></button>";

    const part = document.querySelector("#part");
    const holds = ["field", "choice", "option", "other"].filter((id) => {
      document.getElementById(id)?.focus();

      return holdsFocus(part);
    });

    expect(holds).toEqual(["field", "choice", "option"]);
    expect(holdsFocus(null)).toBe(false);
  });

  it("should not be in it for what is closed, or is not on the page", () => {
    document.body.innerHTML = "<div id='part'><button aria-expanded='false' aria-controls='picker'></button><button aria-expanded='true' aria-controls='gone'></button></div><div id='picker'><input></div>";
    document.querySelector("input")?.focus();

    expect(holdsFocus(document.querySelector("#part"))).toBe(false);
  });
});
