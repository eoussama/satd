import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { giveGroupName } from "../core/group/change.helper.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../core/group/unit.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { editNest } from "../test/groups.ts";
import { useSelectedGroup } from "./selected-group.hook.ts";



describe("useSelectedGroup", () => {
  beforeEach(() => {
    editNest("a", { Card: ["b", { Icon: ["c"] }] });
  });

  it("should be the one group that is selected, and follow its name", () => {
    const { result } = renderHook(() => useSelectedGroup());

    act(() => selectUnits([toGroupUnit("Card")]));

    expect(result.current?.name).toBe("Card");

    act(() => giveGroupName("Card", "Window"));

    expect(result.current?.name).toBe("Window");

    act(() => useDocumentStore.getState().undo());

    expect(result.current?.name).toBe("Card");
  });

  it("should be none where nothing, several or only what is in one is selected", () => {
    const { result } = renderHook(() => useSelectedGroup());

    expect(result.current).toBeNull();

    act(() => selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]));

    expect(result.current).toBeNull();

    act(() => useDocumentStore.getState().select(["b", "c"]));

    expect(result.current).toBeNull();
  });
});
