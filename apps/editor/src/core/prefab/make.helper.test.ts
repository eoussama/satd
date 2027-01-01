import type { IFakeIndexedDb } from "../../test/indexeddb.ts";
import type { IAskedToast } from "../../test/toasts.ts";

import { undoLabel } from "@satd/history";
import { EFont, EPieceKind } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createCustom } from "../../test/custom.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { putPiece } from "../../test/pieces.ts";
import { knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { recordToasts } from "../../test/toasts.ts";
import { nameGroup } from "../group/name.helper.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { startProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { readProject } from "../storage/projects.helper.ts";
import { findWork } from "../tabs/work.helper.ts";
import { canMakePrefab, makePrefab as make } from "./make.helper.ts";



let fake: IFakeIndexedDb;
let toasts: ReadonlyArray<IAskedToast> = [];
let stop: () => void = () => {};

/**
 * @description
 * Read the groups of the document
 *
 * @returns The groups
 */
function groups(): ReturnType<typeof useDocumentStore.getState>["history"]["present"]["state"]["groups"] {
  return useDocumentStore.getState().history.present.state.groups;
}

describe("making a prefab", () => {
  beforeEach(() => {
    ({ toasts, stop } = recordToasts());
    fake = createFakeIndexedDb();
    vi.stubGlobal("indexedDB", fake.factory);
    editNest("a", "b", { Card: ["c", { Art: ["d"] }] });
  });

  afterEach(() => {
    stop();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should take the group that is selected as it is, which is the first copy from then on, as one step", async () => {
    selectUnits([toGroupUnit("Card")]);

    const prefab = await make();

    expect(prefab).toMatchObject({ document: { name: "Card" } });
    expect(prefab?.id).toMatch(/^[\da-f]{12}$/);
    expect(prefab?.document.textdraws.map(({ name }) => name)).toEqual(["c", "d"]);
    expect(groups().find(({ id }) => id === "Card")?.copy).toMatchObject({ prefab: prefab?.id, name: "Card", version: prefab?.version });
    expect(toNest()).toEqual(["a", "b", { Card: ["c", { Art: ["d"] }] }]);
    expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Make a prefab");
  });

  it("should be kept by the browser, known at once, and what the tool puts on the canvas next", async () => {
    useViewStore.getState().setScreen({ width: 1280, height: 720 });
    selectUnits([toGroupUnit("Card")]);

    const prefab = await make();
    const [, kept] = await readProject(prefab!.id);

    expect(kept?.summary).toMatchObject({ name: "Card", count: 2, isPrefab: true });
    // It opens on the screen it was made on.
    expect(kept?.project.editor.screen).toEqual({ width: 1280, height: 720 });
    expect(usePrefabStore.getState().prefabs).toEqual([prefab]);
    expect(useProjectStore.getState().projects.map(({ id }) => id)).toEqual([prefab?.id]);
    expect(useToolStore.getState().picked.prefab).toBe(prefab?.id);
  });

  it("should put what is selected in a group first when it is no plain group, in the same step", async () => {
    selectUnits([toTextDrawUnit("a"), toTextDrawUnit("b")]);
    await make();

    expect(toNest()).toEqual([{ "Prefab 1": ["a", "b"] }, { Card: ["c", { Art: ["d"] }] }]);
    expect(groups().map(({ id }) => id)).toContain("Prefab 1");

    // A copy is held by the prefab that is made of it, and stays a copy in there.
    await make();

    const [outer, inner] = usePrefabStore.getState().prefabs.toReversed();

    expect(toNest()).toEqual([{ "Prefab 2": [{ "Prefab 1": ["a", "b"] }] }, { Card: ["c", { Art: ["d"] }] }]);
    expect(outer?.document.groups.map(({ copy }) => copy?.prefab)).toEqual([inner?.id]);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().undo();

    expect(toNest()).toEqual(["a", "b", { Card: ["c", { Art: ["d"] }] }]);
    expect(usePrefabStore.getState().prefabs).toHaveLength(2);
  });

  it("should hold what is ready-made as it is, in a group that takes its name", async () => {
    const put = putPiece(useDocumentStore.getState().history.present.state, EPieceKind.BUTTON, { text: "Buy" });

    useDocumentStore.getState().open(nameGroup(put, "button", "Buy")[0]);
    useDocumentStore.getState().select([], ["Buy"]);

    const prefab = await make();

    expect(prefab?.document.name).toBe("Buy");
    expect(prefab?.document.groups.map(({ name, piece }) => [name, piece?.kind, piece?.values.text])).toEqual([["Rounded button", "button", "Buy"]]);
    expect(prefab?.document.textdraws).toHaveLength(7);
    // What is set on it is what each copy can have its own of, from the start.
    expect(prefab?.document.settings?.map(({ name, value }) => [name, value])).toEqual([["Text", "Buy"], ["Text color", 0xFFFFFFFF], ["Color", 0x2F7DEBFF], ["Corner", 6]]);
    expect(useDocumentStore.getState().selectedGroups).toEqual(["Buy"]);
    // The copy follows the original, and so is no longer ready-made by itself.
    expect(groups().filter(({ name }) => /Buy|button/.test(name)).map(({ copy, group, name, piece }) => [name, group, copy?.prefab, piece])).toEqual([["Buy", null, prefab?.id, undefined], ["Rounded button", "Buy", undefined, undefined]]);
  });

  it("should give it the next name that is free where another prefab has that of the group", async () => {
    knowPrefabs(makePrefab("p1", "Card"));
    selectUnits([toGroupUnit("Card")]);

    expect((await make())?.document.name).toBe("Card 2");
  });

  it("should change nothing where the browser cannot keep it, and say so", async () => {
    const { history } = useDocumentStore.getState();

    fake.full = true;
    selectUnits([toGroupUnit("Card")]);

    expect(await make()).toBeNull();
    expect(useDocumentStore.getState().history).toBe(history);
    expect(usePrefabStore.getState().prefabs).toEqual([]);
    expect(toasts.at(-1)?.description).toMatch(/^Card could not be made a prefab\. /);
  });

  it("should leave alone what was changed while it was kept", async () => {
    selectUnits([toGroupUnit("Card")]);

    const making = make();

    useDocumentStore.getState().change("Rename", document => ({ ...document, name: "Other" }));

    expect((await making)?.document.name).toBe("Card");
    expect(groups().some(({ copy }) => copy !== undefined)).toBe(false);
    expect(toasts.at(-1)?.description).toContain("follows nothing");
  });

  it("should be the first copy in the project it was made in, though another tab was gone to while it was kept", async () => {
    selectUnits([toGroupUnit("Card")]);

    const { id } = useProjectStore.getState();
    const making = make();

    startProject();

    const prefab = await making;
    const { history, selectedGroups, selection } = findWork(id)!.document;

    expect(history.present.state.groups.find(({ name }) => name === "Card")?.copy?.prefab).toBe(prefab?.id);
    expect([undoLabel(history), selectedGroups, selection]).toEqual(["Make a prefab", ["Card"], ["c", "d"]]);
    expect(groups()).toEqual([]);
    expect(toasts).toEqual([]);
  });

  it("should make one, however often it is asked for before the browser has kept that", async () => {
    selectUnits([toGroupUnit("Card")]);

    const made = await Promise.all([make(), make(), make()]);

    expect(made).toEqual([usePrefabStore.getState().prefabs[0], null, null]);
    expect(usePrefabStore.getState().prefabs).toHaveLength(1);
    expect(toasts).toEqual([]);

    selectUnits([toTextDrawUnit("a")]);
    expect(await make()).not.toBeNull();
  });

  it("should take the custom models along that show in it, and no others", async () => {
    useCustomStore.getState().open([createCustom(-1000), createCustom(-1001), createCustom(-1002)]);
    useDocumentStore.getState().change("Dress", document => ({
      ...document,
      textdraws: document.textdraws.map(textdraw => textdraw.id === "c" ? { ...textdraw, font: EFont.PREVIEW, preview: { ...textdraw.preview, model: -1001 } } : textdraw.id === "d" ? { ...textdraw, text: "mdl-1002:skin" } : textdraw),
    }));
    selectUnits([toGroupUnit("Card")]);

    expect((await make())?.customs.map(({ model }) => model)).toEqual([-1002, -1001]);
  });

  it("should be there for whatever can be held together", () => {
    expect(canMakePrefab()).toBe(false);

    selectUnits([toTextDrawUnit("a")]);
    expect(canMakePrefab()).toBe(true);

    selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]);
    expect(canMakePrefab()).toBe(true);
  });
});
