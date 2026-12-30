import { beforeEach, describe, expect, it } from "vitest";

import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { knowPrefabs, makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { listPrefabs, readPickedPrefab } from "./pick.helper.ts";



const BUTTON = makePrefab("p1", "Button 10");
const CARD = revisePrefab(makePrefab("p2", "button 2"), "label", { text: "Card" });

describe("which prefab is put on the canvas", () => {
  beforeEach(() => knowPrefabs(BUTTON, CARD));

  it("should be the one that was picked last, and the one that was changed last while none was, or that one is gone", () => {
    expect(readPickedPrefab()).toBe(CARD);

    useToolStore.getState().pick({ prefab: "p1" });
    expect(readPickedPrefab()).toBe(BUTTON);

    useToolStore.getState().pick({ prefab: "gone" });
    expect(readPickedPrefab()).toBe(CARD);
  });

  it("should be another one than the prefab that is edited, unless there is no other", () => {
    useToolStore.getState().pick({ prefab: "p1" });
    useProjectStore.setState({ id: "p1", prefab: { version: 1000, shaped: 1000, origin: { x: 0, y: 0 } } });

    expect(readPickedPrefab()).toBe(CARD);

    useProjectStore.setState({ id: "p2" });
    expect(readPickedPrefab()).toBe(BUTTON);
  });

  it("should be found by its name in the order a person puts names in", () => {
    expect(listPrefabs().map(({ document }) => document.name)).toEqual(["button 2", "Button 10"]);
  });
});
