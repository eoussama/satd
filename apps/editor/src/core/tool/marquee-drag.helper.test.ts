import type { ISelected } from "../types/selected.type.ts";

import { groupMembers } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { createMarqueeDrag } from "./marquee-drag.helper.ts";



const NONE = { shift: false, alt: false, mod: false };

/**
 * @description
 * Tell what was selected before a drag, where it was in no group
 *
 * @param selection - The ids of the TextDraws
 * @returns What was selected
 */
function pick(...selection: ReadonlyArray<string>): ISelected {
  return { selection, selectedGroups: [] };
}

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
    const drag = createMarqueeDrag({ x: 350, y: 150 }, pick());

    drag.move({ x: 90, y: 90 }, NONE);

    expect(useToolStore.getState().drag).toMatchObject({ marquee: { rect: { x: 90, y: 90, width: 260, height: 60 }, ids: ["a", "b"] }, readout: "2 touched" });
    expect(useDocumentStore.getState().selection).toEqual([]);

    drag.end();

    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);
    expect(useToolStore.getState().drag).toBeNull();
  });

  it("should go by the keys as they are at each move: what it encloses with Alt, and what was selected too with Shift", () => {
    const drag = createMarqueeDrag({ x: 350, y: 210 }, pick("c"));

    drag.move({ x: 90, y: 90 }, { ...NONE, alt: true });

    expect(useToolStore.getState().drag).toMatchObject({ marquee: { ids: ["a"] }, readout: "1 enclosed" });

    drag.move({ x: 90, y: 90 }, { ...NONE, shift: true });

    expect(useToolStore.getState().drag?.marquee?.ids).toEqual(["c", "a", "b"]);
  });

  describe("over a group", () => {
    beforeEach(() => {
      useDocumentStore.getState().change("Group", document => groupMembers(document, { groups: [], textdraws: ["a", "b"] }, { id: "g", name: "Card" }));
      useDocumentStore.getState().select([]);
    });

    it("should select all of it as one once anything of it is touched, and count it as one", () => {
      const drag = createMarqueeDrag({ x: 90, y: 90 }, pick());

      drag.move({ x: 120, y: 120 }, NONE);

      expect(useToolStore.getState().drag).toMatchObject({ marquee: { ids: ["a", "b"], groups: ["g"] }, readout: "1 touched" });

      drag.end();

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["a", "b"], selectedGroups: ["g"] });
    });

    it("should select it with Alt only when all of it is enclosed", () => {
      const drag = createMarqueeDrag({ x: 90, y: 90 }, pick());

      drag.move({ x: 250, y: 250 }, { ...NONE, alt: true });

      expect(useToolStore.getState().drag).toMatchObject({ marquee: { ids: [], groups: [] }, readout: "0 enclosed" });

      drag.move({ x: 450, y: 250 }, { ...NONE, alt: true });

      expect(useToolStore.getState().drag).toMatchObject({ marquee: { groups: ["g"] }, readout: "1 enclosed" });
    });

    it("should select the TextDraws themselves with Control or Command, beside what was selected", () => {
      const drag = createMarqueeDrag({ x: 90, y: 90 }, pick("c"));

      drag.move({ x: 120, y: 120 }, { ...NONE, mod: true });

      expect(useToolStore.getState().drag?.marquee).toMatchObject({ ids: ["c", "a"], groups: [] });
    });

    it("should leave the group selected that was when it is given up", () => {
      const drag = createMarqueeDrag({ x: 490, y: 90 }, { selection: ["a", "b"], selectedGroups: ["g"] });

      drag.move({ x: 520, y: 120 }, NONE);
      drag.cancel();

      expect(useDocumentStore.getState()).toMatchObject({ selection: ["a", "b"], selectedGroups: ["g"] });
    });
  });

  it("should select what was selected before it when it is given up", () => {
    const drag = createMarqueeDrag({ x: 350, y: 150 }, pick("c"));

    drag.move({ x: 90, y: 90 }, NONE);
    drag.cancel();

    expect(useDocumentStore.getState().selection).toEqual(["c"]);
    expect(useToolStore.getState().drag).toBeNull();
  });
});
