import type { IDocument, ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw, EFont, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { layOut } from "../../test/layout.ts";
import { createRandom } from "../../test/random.ts";
import { toGroupRowKey } from "../layers/rows.helper.ts";
import { canGroupSelection, giveGroupName, groupSelection, isSelectionInGroup, selectAround, selectInside, ungroupSelection } from "./change.helper.ts";
import { listInside } from "./inside.helper.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "./unit.helper.ts";



/**
 * @description
 * Count the steps that can be undone
 *
 * @returns How many there are
 */
function steps(): number {
  return useDocumentStore.getState().history.past.length;
}

describe("grouping what is selected", () => {
  beforeEach(() => {
    editNest("a", "b", { Card: ["c", "d"] }, "e");
  });

  it("should hold it together where the topmost stood, select the group, and be one step", () => {
    selectUnits([toTextDrawUnit("a"), toTextDrawUnit("e")]);

    expect(canGroupSelection()).toBe(true);

    groupSelection();

    expect(toNest()).toEqual(["b", { Card: ["c", "d"] }, { "Group 1": ["a", "e"] }]);
    expect(getSelectedUnits()).toEqual([toGroupUnit("Group 1")]);
    expect([steps(), undoLabel(useDocumentStore.getState().history)]).toEqual([1, "Group"]);

    useDocumentStore.getState().undo();

    expect(toNest()).toEqual(["a", "b", { Card: ["c", "d"] }, "e"]);
    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toTextDrawUnit("e")]);
  });

  it("should nest a group that is selected as one", () => {
    selectUnits([toGroupUnit("Card"), toTextDrawUnit("b")]);
    groupSelection();

    expect(toNest()).toEqual(["a", { "Group 1": ["b", { Card: ["c", "d"] }] }, "e"]);
  });

  it("should not be possible with nothing selected", () => {
    selectUnits([]);

    expect(canGroupSelection()).toBe(false);
  });
});

describe("taking groups apart", () => {
  it("should leave what is in them where it is, the groups in them whole, and select it all with what else was", () => {
    const { textdraws } = editNest({ Card: ["a", { Buttons: ["b", "c"] }] }, "d", "e");

    selectUnits([toGroupUnit("Card"), toTextDrawUnit("d")]);
    ungroupSelection();

    expect(toNest()).toEqual(["a", { Buttons: ["b", "c"] }, "d", "e"]);
    expect(useDocumentStore.getState().history.present.state.textdraws.map(({ id, position }) => [id, position])).toEqual(textdraws.map(({ id, position }) => [id, position]));
    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toGroupUnit("Buttons"), toTextDrawUnit("d")]);
    expect([steps(), undoLabel(useDocumentStore.getState().history)]).toEqual([1, "Ungroup"]);

    useDocumentStore.getState().undo();

    expect(getSelectedUnits()).toEqual([toGroupUnit("Card"), toTextDrawUnit("d")]);
  });
});

describe("the picture of the screen", () => {
  const random = createRandom(14);
  const pick = (count: number): number => Math.floor(random() * count);

  /**
   * @description
   * Make a document of TextDraws of every kind that lie over one another, of either scope
   *
   * @returns The document
   */
  function scatter(): IDocument {
    const textdraws = Array.from({ length: 4 + pick(20) }, (_, index) => createTextDraw({
      id: `t${index}`,
      name: `t${index}`,
      scope: random() < 0.3 ? EScope.PLAYER : EScope.GLOBAL,
      font: [EFont.SUBTITLES, EFont.PRICEDOWN, EFont.SPRITE, EFont.PREVIEW][pick(4)],
      text: ["LD_SPAC:white", "~r~Cash~n~100", "_"][pick(3)],
      position: { x: pick(600), y: pick(400) },
      letterSize: { x: random(), y: random() * 4 },
      textSize: { x: pick(640), y: pick(200) },
      useBox: random() < 0.4,
      outline: pick(3),
      shadow: pick(3),
    }));

    return createDocument({ name: "Scattered", textdraws });
  }

  it("should be the same with what stands together grouped, in groups in groups as well, and with every group taken apart again", () => {
    for (let round = 0; round < 60; round++) {
      const before = scatter();
      const picture = layOut(before.textdraws);

      useDocumentStore.getState().open(before);

      for (let step = 0; step < 6; step++) {
        const { state } = useDocumentStore.getState().history.present;
        // What stands right after one another in the drawing order, each group as one.
        const inside = listInside(state, null);
        const from = pick(inside.length);

        selectUnits(inside.slice(from, from + 1 + pick(inside.length - from)));
        groupSelection();

        expect(useDocumentStore.getState().selectedGroups).toHaveLength(1);

        const { textdraws } = useDocumentStore.getState().history.present.state;
        const layout = layOut(textdraws);

        expect(textdraws.map(({ id }) => id)).toEqual(before.textdraws.map(({ id }) => id));
        expect([layout.list, layout.previews, layout.slots]).toEqual([picture.list, picture.previews, picture.slots]);
      }

      while (useDocumentStore.getState().history.present.state.groups.length > 0) {
        selectUnits(useDocumentStore.getState().history.present.state.groups.slice(0, 1).map(({ id }) => toGroupUnit(id)));
        ungroupSelection();
      }

      expect(useDocumentStore.getState().history.present.state).toEqual(before);
    }
  });

  it("should be the same but for what came up to the topmost when what is grouped stood apart", () => {
    for (let round = 0; round < 60; round++) {
      const before = scatter();
      const grouped = new Set(before.textdraws.map(({ id }) => id).filter(() => random() < 0.3));

      useDocumentStore.getState().open(before);
      selectUnits([...grouped].map(toTextDrawUnit));

      if (!canGroupSelection()) {
        continue;
      }

      groupSelection();

      const { textdraws } = useDocumentStore.getState().history.present.state;

      for (const scope of Object.values(EScope)) {
        const drawn = (list: ReadonlyArray<ITextDraw>): Array<string> => list.filter(textdraw => textdraw.scope === scope).map(({ id }) => id);
        const [old, now] = [drawn(before.textdraws), drawn(textdraws)];
        const together = now.filter(id => grouped.has(id));

        expect(now.filter(id => !grouped.has(id))).toEqual(old.filter(id => !grouped.has(id)));
        expect(together).toEqual(old.filter(id => grouped.has(id)));
        expect(now.slice(now.indexOf(together[0] ?? ""), now.indexOf(together[0] ?? "") + together.length)).toEqual(together);
      }
    }
  });
});

describe("going in and out with the keyboard", () => {
  beforeEach(() => {
    editNest("a", { Card: ["b", { Buttons: ["c", "d"] }] });
  });

  it("should select what is right in a group, and with that the groups in it", () => {
    selectUnits([toGroupUnit("Card")]);
    selectInside();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("b"), toGroupUnit("Buttons")]);
    expect(steps()).toBe(0);
  });

  it("should go into every group that is selected, and leave what is in none selected with that", () => {
    editNest("a", { Card: ["b", "c"] }, { Icon: ["d"] }, "e");
    selectUnits([toGroupUnit("Card"), toTextDrawUnit("a"), toGroupUnit("Icon")]);
    selectInside();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("b"), toTextDrawUnit("c"), toTextDrawUnit("a"), toTextDrawUnit("d")]);
  });

  it("should select the group around, and end outside of every group", () => {
    selectUnits([toTextDrawUnit("c"), toTextDrawUnit("d")]);

    expect(isSelectionInGroup()).toBe(true);

    selectAround();

    expect(getSelectedUnits()).toEqual([toGroupUnit("Buttons")]);

    selectAround();

    expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);
    expect(isSelectionInGroup()).toBe(false);
  });

  it("should keep what is in no group while the rest goes out", () => {
    selectUnits([toTextDrawUnit("a"), toTextDrawUnit("d")]);
    selectAround();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toGroupUnit("Buttons")]);
  });

  it("should be in one group alone once the group around both is reached", () => {
    selectUnits([toTextDrawUnit("b"), toGroupUnit("Buttons")]);
    selectAround();

    expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);
  });
});

describe("naming a group", () => {
  it("should be one step, and leave it selected, open and on its row", () => {
    editNest("a", { Card: ["b"] });
    selectUnits([toGroupUnit("Card")]);

    const { id } = useProjectStore.getState();

    useLayersStore.getState().setOpen(id, ["Card"], true);
    useLayersStore.getState().track(toGroupRowKey(0, "Card"), toGroupRowKey(0, "Card"));
    giveGroupName("Card", "Window");

    expect(toNest()).toEqual(["a", { Window: ["b"] }]);
    expect(getSelectedUnits()).toEqual([toGroupUnit("Window")]);
    expect([...useLayersStore.getState().opened.get(id) ?? []]).toContain("Window");
    expect(useLayersStore.getState().active).toBe(toGroupRowKey(0, "Window"));
    expect([steps(), undoLabel(useDocumentStore.getState().history)]).toEqual([1, "Rename"]);

    giveGroupName("Window", "  ");

    expect(steps()).toBe(1);
  });
});
