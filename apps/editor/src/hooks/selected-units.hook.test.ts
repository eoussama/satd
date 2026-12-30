import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { renameDocument } from "../core/document/document.helper.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../core/group/unit.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { editNest } from "../test/groups.ts";
import { useSelectedUnits } from "./selected-units.hook.ts";



describe("useSelectedUnits", () => {
  beforeEach(() => {
    editNest("a", { Card: ["b", "c"] });
  });

  it("should be a group that is selected as one, and what stands beside it, in the order they were selected", () => {
    const { result } = renderHook(() => useSelectedUnits());

    expect(result.current).toEqual([]);

    act(() => selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]));

    expect(result.current).toEqual([toGroupUnit("Card"), toTextDrawUnit("a")]);

    act(() => useDocumentStore.getState().select(["b", "c"]));

    expect(result.current).toEqual([toTextDrawUnit("b"), toTextDrawUnit("c")]);
  });

  it("should stay the very same list in another document as long as the same is selected", () => {
    const { result } = renderHook(() => useSelectedUnits());

    act(() => selectUnits([toGroupUnit("Card")]));

    const before = result.current;

    act(() => useDocumentStore.getState().change("Rename document", document => renameDocument(document, "Speedometer")));

    expect(result.current).toBe(before);
  });
});
