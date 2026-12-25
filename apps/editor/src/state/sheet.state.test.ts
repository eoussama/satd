import { createDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { readSheet } from "../core/sheet/reading.helper.ts";
import { useSheetStore } from "./sheet.state.ts";



describe("the store of the text", () => {
  const reading = readSheet("a { }");
  const said = { reading, document: createDocument({ name: "", textdraws: reading.textdraws }) };

  it("should start with a project that has no text", () => {
    expect(useSheetStore.getState()).toMatchObject({ kept: null, said: null, typed: null, draft: null, note: null });
  });

  it("should take a text with what is to be known of it, and be done with what was typed", () => {
    useSheetStore.getState().hold({ source: "a {", reading: null });

    expect(useSheetStore.getState().draft?.source).toBe("a {");

    useSheetStore.getState().take(said, reading, "Something");

    expect(useSheetStore.getState()).toMatchObject({ said, typed: reading, draft: null, note: "Something" });

    useSheetStore.getState().take(said, null);

    expect(useSheetStore.getState()).toMatchObject({ typed: null, note: null });
  });

  it("should begin anew with the text of a project that is opened", () => {
    useSheetStore.getState().take(said, reading, "Something");
    useSheetStore.getState().open("b { }");

    expect(useSheetStore.getState()).toMatchObject({ kept: "b { }", said: null, typed: null, draft: null, note: null });
  });
});
