import { describe, expect, it } from "vitest";

import { useImportStore } from "./import.state.ts";



describe("the import store", () => {
  it("should start with no code", () => {
    expect(useImportStore.getState()).toMatchObject({ source: "", file: null });
  });

  it("should take code with a line feed at the end of each line, and the name of the file it came from", () => {
    useImportStore.getState().take("a;\r\nb;\rc;\n", "hud.pwn");

    expect(useImportStore.getState()).toMatchObject({ source: "a;\nb;\nc;\n", file: "hud.pwn" });

    useImportStore.getState().take("d;");

    expect(useImportStore.getState()).toMatchObject({ source: "d;", file: null });
  });

  it("should take the code alone of the answer of a chat", () => {
    useImportStore.getState().take("Here:\n```pawn\na = 1;\n```\nBye.");

    expect(useImportStore.getState().source).toBe("a = 1;\n");
  });

  it("should be of its file as it is edited, until nothing of it is left", () => {
    useImportStore.getState().take("a;", "hud.pwn");
    useImportStore.getState().edit("a; b;");

    expect(useImportStore.getState()).toMatchObject({ source: "a; b;", file: "hud.pwn" });

    useImportStore.getState().edit("");

    expect(useImportStore.getState()).toMatchObject({ source: "", file: null });
  });

  it("should know where the caret is while a field says so that another one takes the place of", () => {
    useImportStore.getState().edit("a; b;", 3);

    expect(useImportStore.getState().caret).toBe(3);

    useImportStore.getState().edit("a; b; c;");

    expect(useImportStore.getState().caret).toBe(0);
  });

  it("should let go of the code", () => {
    useImportStore.getState().take("a;", "hud.pwn");
    useImportStore.getState().clear();

    expect(useImportStore.getState()).toMatchObject({ source: "", file: null });
  });
});
