import { describe, expect, it, vi } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { DISTANCES_PART } from "../consts/part.const.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { keepDistances } from "./distance-part.helper.ts";



describe("what has distances show", () => {
  it("should ask for what measures them once Alt is held, and measure as it arrives, until it is stopped", async () => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 } });
    useViewStore.getState().toggleOption(EViewOption.RULERS);
    addSprite("a", 100, 100);
    useDocumentStore.getState().select(["a"]);
    useCursorStore.getState().move({ x: 300, y: 300 });

    const stop = keepDistances();

    expect(DISTANCES_PART.get()).toBeNull();

    useToolStore.getState().setMeasuring(true);
    await vi.waitFor(() => expect(useToolStore.getState().distances).not.toBeNull());

    stop();
    useToolStore.getState().measure(null);
    useCursorStore.getState().move({ x: 302, y: 300 });
    expect(useToolStore.getState().distances).toBeNull();
  });
});
