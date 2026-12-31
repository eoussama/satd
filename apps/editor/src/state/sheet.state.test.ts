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
    useSheetStore.getState().ask("box");
    useSheetStore.getState().open("b { }");

    expect(useSheetStore.getState()).toMatchObject({ kept: "b { }", said: null, typed: null, draft: null, note: null, asked: null });
  });

  it("should take what is typed for a field that is on its way, until the field has the keys", () => {
    expect(useSheetStore.getState().asked).toBeNull();

    useSheetStore.getState().ask();

    expect(useSheetStore.getState().asked).toBe("");

    useSheetStore.getState().ask("box");

    expect(useSheetStore.getState()).toMatchObject({ asked: "box", behind: 0 });

    useSheetStore.getState().ask("box {}", 1);

    expect(useSheetStore.getState()).toMatchObject({ asked: "box {}", behind: 1 });

    // Asked again while that is still on its way, it goes on with what was typed.
    useSheetStore.getState().letGo();
    expect(useSheetStore.getState()).toMatchObject({ asked: "box {}", isLeft: true });
    useSheetStore.getState().ask();
    expect(useSheetStore.getState()).toMatchObject({ asked: "box {}", isLeft: false });

    useSheetStore.getState().answer();

    expect(useSheetStore.getState()).toMatchObject({ asked: null, behind: 0 });

    useSheetStore.getState().ask();
    useSheetStore.getState().letGo();
    expect(useSheetStore.getState()).toMatchObject({ asked: null, isLeft: false });
  });

  it("should keep where the caret was, for as long as the project is open", () => {
    const caret = { source: "a { }", anchor: 3, head: 3 };

    useSheetStore.getState().leave(caret);

    expect(useSheetStore.getState().caret).toBe(caret);

    useSheetStore.getState().open(null);

    expect(useSheetStore.getState().caret).toBeNull();
  });
});
