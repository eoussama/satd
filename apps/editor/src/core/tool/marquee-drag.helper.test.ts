import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { createMarqueeDrag } from "./marquee-drag.helper.ts";



const NONE = { shift: false, alt: false, mod: false };

describe("a drag that draws a rectangle", () => {
  // On a screen of 640 by 448 a canvas unit is a world unit.
  beforeEach(() => {
    useViewStore.getState().setScreen({ width: 640, height: 448 });
    addSprite("a", 100, 100);
    addSprite("b", 300, 100);
    addSprite("c", 500, 100);
    useDocumentStore.getState().select([]);
  });

  it("should tell what it touches while it goes on, and select it once it ends", () => {
    const drag = createMarqueeDrag({ x: 350, y: 150 }, []);

    drag.move({ x: 90, y: 90 }, NONE);

    expect(useToolStore.getState().drag).toMatchObject({ marquee: { rect: { x: 90, y: 90, width: 260, height: 60 }, ids: ["a", "b"] }, readout: "2 touched" });
    expect(useDocumentStore.getState().selection).toEqual([]);

    drag.end();

    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);
    expect(useToolStore.getState().drag).toBeNull();
  });

  it("should go by the keys as they are at each move: what it encloses with Alt, and what was selected too with Shift", () => {
    const drag = createMarqueeDrag({ x: 350, y: 210 }, ["c"]);

    drag.move({ x: 90, y: 90 }, { ...NONE, alt: true });

    expect(useToolStore.getState().drag).toMatchObject({ marquee: { ids: ["a"] }, readout: "1 enclosed" });

    drag.move({ x: 90, y: 90 }, { ...NONE, shift: true });

    expect(useToolStore.getState().drag?.marquee?.ids).toEqual(["c", "a", "b"]);
  });

  it("should select what was selected before it when it is given up", () => {
    const drag = createMarqueeDrag({ x: 350, y: 150 }, ["c"]);

    drag.move({ x: 90, y: 90 }, NONE);
    drag.cancel();

    expect(useDocumentStore.getState().selection).toEqual(["c"]);
    expect(useToolStore.getState().drag).toBeNull();
  });
});
