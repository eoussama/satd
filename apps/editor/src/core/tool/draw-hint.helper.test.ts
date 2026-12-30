import { describe, expect, it } from "vitest";

import { useProjectStore } from "../../state/project.state.ts";
import { knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { describeDrawTool } from "./draw-hint.helper.ts";



describe("what is said of a tool that draws", () => {
  it("should be what a drag, a click and a key do, by the kind it draws", () => {
    expect(describeDrawTool(ETextDrawKind.TEXT)).toEqual({ drag: "Drag to draw a text", click: "Click for the usual size", key: "Enter for the middle", pick: null });
    expect(describeDrawTool(ETextDrawKind.PREVIEW).drag).toBe("Drag to draw a model preview");
    expect([ETextDrawKind.SPRITE, ETextDrawKind.PREVIEW].map(kind => describeDrawTool(kind).pick)).toEqual(["S to pick another", "M to pick another"]);
  });

  it("should be which prefab is put there, or that it cannot be where it is the one that is edited", () => {
    knowPrefabs(makePrefab());

    expect(describeDrawTool(EToolKind.PREFAB)).toEqual({ drag: "Click to put Button there", click: "Drag to see it in its place first", key: "Enter for the middle", pick: "P to pick another" });

    useProjectStore.setState({ id: "p1", prefab: { version: 1000, shaped: 1000, origin: { x: 0, y: 0 } } });

    expect(describeDrawTool(EToolKind.PREFAB)).toEqual({ drag: "Button cannot be put here", click: "A prefab cannot be in itself", key: null, pick: null });
  });

  it("should be no key where the user took it away", () => {
    expect(describeDrawTool(ETextDrawKind.BOX, { [ECommand.EDIT_CONTENT]: [] }).key).toBeNull();
  });
});
