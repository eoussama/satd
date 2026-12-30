import { createDocument, createTextDraw, EFont } from "@satd/model";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useLayersStore } from "../state/layers.state.ts";
import { useModelStore } from "../state/model.state.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useLayerSearch } from "./layer-search.hook.ts";



const DOCUMENT = createDocument({
  name: "Shop",
  textdraws: [
    createTextDraw({ id: "bin", name: "bin_view", font: EFont.PREVIEW, preview: { model: 1337 } }),
    createTextDraw({ id: "title", name: "title", text: "Score" }),
  ],
});

describe("useLayerSearch", () => {
  it("should find nothing in particular while nothing is searched for, and what is found once something is", () => {
    const { result } = renderHook(() => useLayerSearch(DOCUMENT));

    expect(result.current).toEqual({ search: "", found: null });

    act(() => useLayersStore.getState().search(useProjectStore.getState().id, "score"));

    expect(result.current).toEqual({ search: "score", found: { textdraws: new Set(["title"]), groups: new Set() } });
  });

  it("should find a model by its name as soon as that is known", () => {
    const { result } = renderHook(() => useLayerSearch(DOCUMENT));

    act(() => useLayersStore.getState().search(useProjectStore.getState().id, "trash can"));

    expect(result.current.found?.textdraws.size).toBe(0);

    act(() => useModelStore.getState().take(new Map([[1337, "trash can"]])));

    expect(result.current.found?.textdraws).toEqual(new Set(["bin"]));
  });

  it("should be the search of the project that is open", () => {
    const { result } = renderHook(() => useLayerSearch(DOCUMENT));
    const { id } = useProjectStore.getState();

    act(() => useLayersStore.getState().search(id, "score"));
    act(() => useProjectStore.getState().open("another"));

    expect(result.current).toEqual({ search: "", found: null });

    act(() => useProjectStore.getState().open(id));

    expect(result.current.search).toBe("score");
  });
});
