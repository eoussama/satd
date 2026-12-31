import type { ISize } from "@satd/viewport";

import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { placeParts, tidyNumber } from "@satd/prefab";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { changeFrame } from "../group/frame.helper.ts";
import { createScaler } from "./scale.helper.ts";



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
});
