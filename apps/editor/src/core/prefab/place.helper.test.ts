import type { IAskedToast } from "../../test/toasts.ts";

import { undoLabel } from "@satd/history";
import { createDocument } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createCustom } from "../../test/custom.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { GILDED, keepPalettes, regild, SHOP } from "../../test/palettes.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { getSelectedUnits, selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { addPrefab, createPrefabDrag, placePrefab, takeCustoms } from "./place.helper.ts";



const BUTTON = makePrefab();
let toasts: ReadonlyArray<IAskedToast> = [];
let stop: () => void = () => {};

const KEYS = { alt: false, mod: false, shift: false };

/**
 * @description
 * Tell where the copies of the button are, by the place of the box in each
 *
 * @returns The places
 */
function places(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.filter(({ part }) => part === "back").map(({ position }) => `${position.x} ${position.y}`);
}

/**
 * @description
 * Read what was said last in a toast
 *
 * @returns What it says
 */
function said(): unknown {
  return toasts.at(-1)?.description;
}

describe("putting a prefab on the canvas", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
    knowPrefabs(BUTTON);
    // A screen of the shape of the canvas, on which a unit is as wide as it is high.
    useViewStore.getState().setScreen({ width: 640, height: 448 });
    useViewStore.getState().resizeStage({ x: 0, y: 0, width: 640, height: 448 });
    useSettingsStore.getState().setCanvas({ round: true, roundStep: 1 });
    editNest();
  });

  afterEach(() => stop());

  it("should put it in the middle of what shows, as one step, and select the group it is", () => {
    addPrefab(BUTTON);

    expect(toNest()).toEqual([{ Button: ["back", "label", { art: ["icon"] }] }]);
    expect(getSelectedUnits()).toEqual([toGroupUnit("Button")]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Add Button");
    expect(useDocumentStore.getState().history.present.state.groups[0]?.copy).toMatchObject({ prefab: "p1", version: 1000 });

    useDocumentStore.getState().undo();

    expect(toNest()).toEqual([]);
  });

  it("should never put one right on another, and give each names of its own", () => {
    addPrefab(BUTTON);
    selectUnits([]);
    addPrefab(BUTTON);

    expect(toNest()).toEqual([{ Button: ["back", "label", { art: ["icon"] }] }, { "Button 2": ["back2", "label2", { "art 2": ["icon2"] }] }]);
    expect(new Set(places()).size).toBe(2);
  });

  it("should bring the palette its colors follow along, which goes behind the one of the browser, and leave the one the project has", () => {
    const gilded = { ...BUTTON, document: { ...BUTTON.document, palettes: [SHOP], textdraws: BUTTON.document.textdraws.map(textdraw => ({ ...textdraw, ...GILDED })) } };
    const read = (): ReadonlyArray<unknown> => {
      const { palettes, textdraws } = useDocumentStore.getState().history.present.state;

      return [palettes, new Set(textdraws.filter(({ part }) => part !== undefined).map(({ color, named }) => `${color} ${named?.color?.color}`))];
    };

    knowPrefabs(gilded);
    addPrefab("p1");

    expect(read()).toEqual([[SHOP], new Set([`${GILDED.color} gold`])]);

    useDocumentStore.getState().undo();
    keepPalettes(regild(7));
    addPrefab("p1");

    expect(read()).toEqual([[regild(7)], new Set(["7 gold"])]);

    useDocumentStore.getState().open({ ...createDocument({ name: "Shop" }), palettes: [regild(5)] });
    addPrefab("p1");

    expect(read()).toEqual([[regild(5)], new Set(["5 gold"])]);
  });

  it("should put it into the group that was gone into", () => {
    editNest({ Card: ["a"] });
    useDocumentStore.getState().select(["a"]);
    addPrefab(BUTTON);

    expect(toNest()).toEqual([{ Card: ["a", { Button: ["back", "label", { art: ["icon"] }] }] }]);
  });

  it("should put its corner where the canvas is clicked, and round it unless it caught on something", () => {
    placePrefab(BUTTON, { x: 50.4, y: 60.2 }, true);

    expect(places()).toEqual(["50 60"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Add Button");
  });

  it("should go along with the pointer until it is let go of, as one step, and be gone when that is given up", () => {
    const drag = createPrefabDrag(BUTTON);

    drag?.move({ x: 20, y: 20 }, KEYS);
    drag?.move({ x: 90, y: 40 }, KEYS);

    expect(places()).toEqual(["90 40"]);
    expect(useToolStore.getState().drag?.readout).toBe("X 90  Y 40");

    drag?.cancel();

    expect(places()).toEqual([]);
    expect(useToolStore.getState().drag).toBeNull();
  });

  it("should put none into itself or where it is held, and say why", () => {
    const card = { ...makePrefab("p2", "Card"), document: editCopies(editNest(), BUTTON, 0) };

    knowPrefabs(card);
    editNest();
    useProjectStore.setState({ id: "p1", prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });
    addPrefab(BUTTON);

    expect(said()).toBe("Button cannot be put here. A prefab cannot be in itself, nor in one that it holds.");
    expect(createPrefabDrag(card)).toBeNull();
    expect(toNest()).toEqual([]);

    useProjectStore.setState({ id: "p2" });
    addPrefab(BUTTON);

    expect(toNest()).toHaveLength(1);
  });

  it("should say that there is nothing in one that is empty", () => {
    addPrefab({ ...BUTTON, document: { ...BUTTON.document, groups: [], textdraws: [] } });

    expect(said()).toBe("There is nothing in Button yet.");
  });

  it("should have its custom models in the project however it is put there, once it is", () => {
    const customs = (): Array<number> => useCustomStore.getState().customs.map(({ model }) => model);

    addPrefab({ ...BUTTON, customs: [createCustom(-1001)] });
    expect(customs()).toEqual([-1001]);

    placePrefab({ ...BUTTON, customs: [createCustom(-1002)] }, { x: 0, y: 0 }, true);
    expect(customs().toSorted()).toEqual([-1001, -1002]);

    createPrefabDrag({ ...BUTTON, customs: [createCustom(-1003)] })?.cancel();
    expect(customs()).toHaveLength(2);
  });

  it("should bring its custom models along, and leave one the project has under the same number", () => {
    const [own, given] = [createCustom(-1000), { ...createCustom(-1000), shape: { name: "other.dff", size: 1, hash: "other" } }];

    takeCustoms([createCustom(-1001)]);
    expect(useCustomStore.getState().customs.map(({ model }) => model)).toEqual([-1001]);

    useCustomStore.getState().open([own]);
    takeCustoms([given]);

    expect(useCustomStore.getState().customs).toEqual([own]);
    expect(said()).toContain("The project has another custom model under -1000 than the prefab");
  });
});
