import { createTextDraw, EFont } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { addTextDraw } from "../core/document/document.helper.ts";
import { readScreenLayout } from "../core/layout/screen.helper.ts";
import { useDocumentStore } from "../state/document.state.ts";
import { useViewStore } from "../state/view.state.ts";
import { useScreenLayout } from "./screen-layout.hook.ts";



describe("useScreenLayout", () => {
  it("should give the layout the stage draws from", () => {
    expect(renderHook(() => useScreenLayout()).result.current).toBe(readScreenLayout());
  });

  it("should follow the document as it is laid out anew", () => {
    const { result } = renderHook(() => useScreenLayout());

    act(() => useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "s", name: "s", font: EFont.SPRITE, text: "hud:radardisc" }))));

    expect(result.current.slots).toBe(1);
    expect(result.current.layouts.has("s")).toBe(true);
  });

  it("should give the same layout when something changes that the layout does not depend on", () => {
    const { result } = renderHook(() => useScreenLayout());
    const before = result.current;

    act(() => useViewStore.getState().panBy({ x: 10, y: 10 }));

    expect(result.current).toBe(before);
  });
});
