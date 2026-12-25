import { createTextDraw } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { addTextDraw, renameDocument } from "../core/document/document.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useHoverStore } from "../state/hover.state.ts";
import { useSelectedTextDraws } from "./selected-textdraws.hook.ts";



describe("useSelectedTextDraws", () => {
  beforeEach(() => {
    for (const id of ["a", "b", "c"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }
  });

  it("should be no TextDraw while nothing is selected", () => {
    const { result } = renderHook(() => useSelectedTextDraws());

    expect(result.current).toEqual([]);
  });

  it("should be the selected TextDraws, in the order of the document", () => {
    const { result } = renderHook(() => useSelectedTextDraws());

    act(() => useDocumentStore.getState().select(["c", "a"]));

    expect(result.current.map(textdraw => textdraw.id)).toEqual(["a", "c"]);
  });

  it("should follow the selection and the document", () => {
    const { result } = renderHook(() => useSelectedTextDraws());

    act(() => useDocumentStore.getState().select(["b"]));
    act(() => useDocumentStore.getState().change("Edit text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, text: "New" } : textdraw) })));

    expect(result.current[0]?.text).toBe("New");

    act(() => useDocumentStore.getState().undo());

    expect(result.current[0]?.text).toBe("_");
  });

  it("should stay the very same list while neither the TextDraws nor the selection change", () => {
    const { result } = renderHook(() => useSelectedTextDraws());

    act(() => useDocumentStore.getState().select(["a"]));

    const before = result.current;

    act(() => useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer")));
    act(() => useDocumentStore.getState().setHidden(["a"], true));
    act(() => useHoverStore.getState().hover("a"));

    expect(result.current).toBe(before);
  });
});
