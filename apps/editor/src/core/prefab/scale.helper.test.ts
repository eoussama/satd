import type { ITextDraw } from "@satd/model";
import type { ISize } from "@satd/viewport";

import type { IKnownPrefab } from "../types/prefab.type.ts";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { countVersion, placeParts, tidyNumber } from "@satd/prefab";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { changeFrame } from "../group/frame.helper.ts";
import { updateHere } from "./follow.helper.ts";
import { createScaler } from "./scale.helper.ts";



vi.mock("../layout/layouter.helper.ts", { spy: true });

const SCREEN: ISize = { width: 1920, height: 1080 };

describe("a copy that is larger than its prefab", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: SCREEN });
  });

  it("should be laid out from the prefab as the handles made it", () => {
    const prefab = makePrefab();

    knowPrefabs(prefab);
    editCopies(nest(), prefab, 30);
    useDocumentStore.getState().select([], ["Button"]);
    changeFrame("Resize", { width: 420, height: 90 });

    const { groups, textdraws } = useDocumentStore.getState().history.present.state;
    const placed = placeParts(prefab, groups[0]!.copy!, createScaler(APPROXIMATE_FONT_DATA, SCREEN));

    for (const [index, { letterSize, position, textSize }] of placed.entries()) {
      const own = textdraws[index]!;

      expect([position.x, position.y, textSize.x, textSize.y].map(tidyNumber).map(value => value.toFixed(1))).toEqual([own.position.x, own.position.y, own.textSize.x, own.textSize.y].map(value => value.toFixed(1)));
      expect(letterSize.x).toBeCloseTo(own.letterSize.x, 3);
      expect(letterSize.y).toBeCloseTo(own.letterSize.y, 3);
    }
  });

  it("should have its letters sized for the lines a text of the original has by now, as if it was made as large after that", () => {
    const say = (prefab: IKnownPrefab, change: Partial<ITextDraw>): IKnownPrefab => {
      const document = { ...prefab.document, textdraws: prefab.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, ...change } : textdraw) };

      return { ...prefab, document, ...countVersion(prefab, prefab.document, document, prefab.version + 1000) };
    };
    const first = say(makePrefab(), { useBox: true });

    for (const next of [say(first, { text: "Far more words than there is room for in one line" }), say(first, { useBox: false })]) {
      knowPrefabs(first);
      editCopies(nest(), first, 30);
      useDocumentStore.getState().select([], ["Button"]);
      changeFrame("Resize", { width: 420, height: 300 });
      knowPrefabs(next);
      updateHere([next]);

      const { groups, textdraws } = useDocumentStore.getState().history.present.state;
      const placed = placeParts(next, groups[0]!.copy!, createScaler(APPROXIMATE_FONT_DATA, SCREEN));

      expect(textdraws.map(({ letterSize }) => letterSize)).toEqual(placed.map(({ letterSize }) => letterSize));
    }
  });

  it("should have the prefab laid out once, however many copies there are of it, and again for another one", async () => {
    // What lays it out was there before it could be watched.
    vi.resetModules();
    await import("@satd/language/english");

    const { createLayouter } = await import("../layout/layouter.helper.ts");
    const { createScaler } = await import("./scale.helper.ts");
    const [prefab, other] = [makePrefab(), makePrefab("p2")];
    const scale = createScaler(APPROXIMATE_FONT_DATA, SCREEN);
    const place = (from: IKnownPrefab, factor: number): ReadonlyArray<ITextDraw> => placeParts(from, { place: { x: 30, y: 40 }, scale: { x: factor, y: factor } }, scale);

    vi.mocked(createLayouter).mockClear();

    const placed = [2, 3, 2].map(factor => place(prefab, factor));

    expect(createLayouter).toHaveBeenCalledOnce();
    expect(placed[2]).toEqual(placed[0]);
    expect(placed[1]).not.toEqual(placed[0]);
    expect(place({ ...other, document: { ...other.document, textdraws: other.document.textdraws.slice(1) } }, 2)).toHaveLength(2);
    expect(createLayouter).toHaveBeenCalledTimes(2);
  });
});
