import { afterEach, describe, expect, it } from "vitest";

import { useLayersStore } from "../../state/layers.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { returnsFocus } from "./focus.ts";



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
