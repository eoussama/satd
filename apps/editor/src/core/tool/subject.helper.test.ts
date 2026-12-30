import { groupMembers } from "@satd/model";
import { EAxis, ESnapSource } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { layGuides } from "../../test/guides.ts";
import { addSprite } from "../../test/pointer.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit, toUnitText } from "../group/unit.helper.ts";
import { createSnapping, readHandled, readHeld, readMovable, readStep } from "./subject.helper.ts";



describe("what the tools act on", () => {
  beforeEach(() => {
    addSprite("a", 100, 100);
    addSprite("b", 300, 100);
    addSprite("c", 500, 100);
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
  });

  it("should be the selected TextDraws that are not locked, in the order of the document, hidden ones included", () => {
    useDocumentStore.getState().select(["c", "b", "a"]);
    useDocumentStore.getState().setLocked(["b"], true);
    useDocumentStore.getState().setHidden(["a"], true);

    expect(readMovable().map(textdraw => textdraw.id)).toEqual(["a", "c"]);
  });

  it("should have handles on what is selected, shown and not locked", () => {
    expect(readHandled()).toBeNull();

    useDocumentStore.getState().select(["b"]);

    expect(readHandled()).toMatchObject({ textdraws: [{ id: "b" }], rect: { x: 300, y: 100, width: 100, height: 100 } });

    useDocumentStore.getState().select(["b", "a"]);

    expect(readHandled()).toMatchObject({ textdraws: [{ id: "a" }, { id: "b" }], rect: { x: 100, y: 100, width: 300, height: 100 } });

    useDocumentStore.getState().setLocked(["b"], true);

    expect(readHandled()).toMatchObject({ textdraws: [{ id: "a" }], rect: { x: 100, width: 100 } });

    useDocumentStore.getState().setHidden(["a"], true);

    expect(readHandled()).toBeNull();
  });

  describe("the one a press holds on to under others", () => {
    const held = (...ids: ReadonlyArray<string>): string | null => readHeld(ids.map(id => toUnitText(toTextDrawUnit(id))));

    beforeEach(() => {
      addSprite("large", 80, 80, 200, 200);
      useDocumentStore.getState().select(["a"]);
    });

    it("should be a selected one that lies whole under another, which nothing else could take hold of", () => {
      expect(held("large", "a")).toBe("textdraw a");
    });

    it("should be none that another lies on, which is what a press there takes", () => {
      useDocumentStore.getState().select(["large"]);

      expect(held("a", "large")).toBeNull();
    });

    it("should be the one a click reached, however it lies", () => {
      useDocumentStore.getState().select(["large"]);
      useToolStore.getState().reach("textdraw large");

      expect(held("a", "large")).toBe("textdraw large");
    });

    it("should be a selected group that lies whole under another, all of it", () => {
      useDocumentStore.getState().change("Group", document => groupMembers(document, { groups: [], textdraws: ["a"] }, { id: "g", name: "Card" }));
      selectUnits([toGroupUnit("g")]);

      expect(readHeld(["textdraw large", "group g"])).toBe("group g");

      // The other sprite of it is far from under the large one.
      useDocumentStore.getState().change("Group", document => groupMembers(document, { groups: ["g"], textdraws: ["b"] }, { id: "h", name: "Both" }));
      selectUnits([toGroupUnit("h")]);

      expect(readHeld(["textdraw large", "group h"])).toBeNull();
    });

    it("should be none on top, none elsewhere, and none of several", () => {
      expect(held("a", "large")).toBeNull();
      expect(held("large")).toBeNull();

      useDocumentStore.getState().select(["a", "b"]);

      expect(held("large", "a")).toBeNull();
    });
  });

  it("should round to the step of the settings, and not at all while they say so", () => {
    useSettingsStore.getState().setCanvas({ roundStep: 0.5 });

    expect(readStep()).toBe(0.5);

    useSettingsStore.getState().setCanvas({ round: false });

    expect(readStep()).toBeNull();
  });

  describe("snapping", () => {
    it("should be to the shown TextDraws that are not dragged", () => {
      useDocumentStore.getState().setHidden(["c"], true);

      expect(createSnapping(new Set(["a"]))()?.targets.neighbors.x.map(neighbor => neighbor.start)).toEqual([300]);
    });

    it("should be to the guides while they show, unless it is a guide that is dragged", () => {
      layGuides([EAxis.X, 230]);

      const read = createSnapping(new Set(["a"]));
      const listGuides = (snapping: ReturnType<typeof read>) => snapping?.targets.candidates.x.filter(candidate => candidate.source === ESnapSource.GUIDE).map(candidate => candidate.position);

      expect(listGuides(read())).toEqual([230]);
      expect(listGuides(createSnapping(new Set(), false)())).toEqual([]);

      useViewStore.getState().toggleOption(EViewOption.GUIDES);

      expect(listGuides(read())).toEqual([]);

      useViewStore.getState().toggleOption(EViewOption.GUIDES);

      expect(listGuides(read())).toEqual([230]);
    });

    it("should be nothing while snapping is off, and be there again once it is on", () => {
      const read = createSnapping(new Set(["a"]));

      useViewStore.getState().toggleOption(EViewOption.SNAPPING);

      expect(read()).toBeNull();

      useViewStore.getState().toggleOption(EViewOption.SNAPPING);

      expect(read()).not.toBeNull();
    });

    it("should be laid out once for a drag, and again when the view or the settings change", () => {
      const read = createSnapping(new Set(["a"]));
      const first = read()?.targets;

      expect(read()?.targets).toBe(first);

      useViewStore.getState().panBy({ x: -350, y: 0 });

      expect(read()?.targets).not.toBe(first);
      expect(read()?.targets.neighbors.x.map(neighbor => neighbor.start)).toEqual([300, 500]);

      useViewStore.getState().panBy({ x: -100, y: 0 });

      expect(read()?.targets.neighbors.x.map(neighbor => neighbor.start)).toEqual([500]);
    });
  });
});
