import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../state/document.state.ts";
import { useToolStore } from "../state/tool.state.ts";
import { addSprite } from "../test/pointer.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



describe("the settled document hook", () => {
  it("should follow the document, and render again only when what is read changes", () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;

      return useSettledDocument(state => state.history.present.state.textdraws.length);
    });

    act(() => addSprite("a", 0, 0));

    expect(result.current).toBe(1);

    const before = renders;

    act(() => useDocumentStore.getState().select(["a"]));

    expect(renders).toBe(before);
  });

  it("should stay with the document as a drag found it, and follow once the drag ends", () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;

      return useSettledDocument(state => state.history.present.state.textdraws);
    });
    const found = result.current;

    act(() => useToolStore.getState().hold(useDocumentStore.getState()));

    const before = renders;

    act(() => addSprite("a", 0, 0));
    act(() => addSprite("b", 0, 0));

    expect(result.current).toBe(found);
    expect(renders).toBe(before);

    act(() => useToolStore.getState().hold(null));

    expect(result.current.map(textdraw => textdraw.id)).toEqual(["a", "b"]);
  });
});
