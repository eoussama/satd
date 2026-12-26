import { beforeEach, describe, expect, it } from "vitest";

import { useViewStore } from "../../state/view.state.ts";
import { fillDocument } from "../../test/menu.ts";
import { ESide } from "../enums/side.enum.ts";
import { findAside } from "./place.helper.ts";



describe("where the command menu stands", () => {
  beforeEach(() => {
    useViewStore.getState().resizeStage({ x: 264, y: 40, width: 912, height: 800 });
    useViewStore.getState().fitScreen();
  });

  it("should be at a side for what covers the whole screen, so that most of it is seen", () => {
    expect(findAside("view:background", 1440)).toBe(ESide.LEFT);
  });

  it("should be in the middle while it covers nothing of what is selected there", () => {
    fillDocument({ id: "Edge", position: { x: 2, y: 200 }, text: "I" });

    expect(findAside("property:font", 1440)).toBeNull();
  });

  it("should be at the side that covers less of what is selected", () => {
    fillDocument({ id: "Near", position: { x: 10, y: 200 }, text: "Near the left" });

    expect(findAside("property:font", 1024)).toBe(ESide.RIGHT);
  });
});
