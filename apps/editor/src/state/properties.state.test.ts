import { describe, expect, it } from "vitest";

import { usePropertiesStore } from "./properties.state.ts";



describe("the properties store", () => {
  it("should start with nothing asked of the panel", () => {
    expect(usePropertiesStore.getState().typing).toBe(false);
  });

  it("should ask the field of the text to take the caret until it has", () => {
    usePropertiesStore.getState().askText();

    expect(usePropertiesStore.getState().typing).toBe(true);

    usePropertiesStore.getState().answer();

    expect(usePropertiesStore.getState().typing).toBe(false);
  });
});
