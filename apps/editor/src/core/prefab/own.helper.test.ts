import type { ICopy, IDocument, ITextDraw } from "@satd/model";

import { createCopyContent } from "@satd/prefab";
import { EHandle } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { nest, toNest } from "../../test/groups.ts";
import { GILDED, SHOP } from "../../test/palettes.ts";
import { editCopies, knowPrefabs, makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { copySelection, cutSelection, pasteFromClipboard } from "../clipboard/clipboard.helper.ts";
import { duplicateCommand } from "../commands/duplicate.command.ts";
import { insertTextDraws } from "../document/document.helper.ts";
import { giveGroupName, ungroupSelection } from "../group/change.helper.ts";
import { changeFrame } from "../group/frame.helper.ts";
import { changeSelection } from "../properties/edit.helper.ts";
import { createMoveDrag } from "../tool/move-drag.helper.ts";
import { createScaleDrag } from "../tool/scale-drag.helper.ts";
import { claimCopies, explainUnplaceable, isPlaceable } from "./own.helper.ts";



const PREFAB = makePrefab();
const NONE = { shift: false, alt: false, mod: true };

/**
 * @description
 * Read the TextDraws of the document
 *
 * @returns The TextDraws
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

/**
 * @description
 * Read what each copy of the document says of itself
 *
 * @returns What each says, by the name of its group
 */
function copies(): Readonly<Record<string, ICopy>> {
  return Object.fromEntries(useDocumentStore.getState().history.present.state.groups.flatMap(({ copy, name }) => copy === undefined ? [] : [[name, copy]]));
}

describe("a copy of a prefab in a project", () => {
  beforeEach(() => {
    knowPrefabs(PREFAB);
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 } });
    editCopies(nest("a"), PREFAB, 0);
  });

  it("should have as its own what a field of the properties changed, for one undo to take back", () => {
    useDocumentStore.getState().select(["label"]);
    changeSelection("Set text", textdraw => ({ ...textdraw, text: "Buy" }));

    expect(textdraws().find(({ id }) => id === "label")).toMatchObject({ part: "label", own: ["text"], text: "Buy" });

    useDocumentStore.getState().undo();

    expect(textdraws().every(({ own }) => own === undefined)).toBe(true);
  });

  it("should only stand elsewhere once it was dragged, whole or by one of its parts", () => {
    useDocumentStore.getState().select([], ["Button"]);

    const drag = createMoveDrag({ x: 10, y: 110 }, "back")!;

    drag.move({ x: 30, y: 115 }, NONE);
    drag.end();

    expect(textdraws().every(({ own }) => own === undefined)).toBe(true);
    expect(copies().Button?.place).toEqual({ x: PREFAB.origin.x + 20, y: PREFAB.origin.y + 5 });

    useDocumentStore.getState().select(["icon"]);

    const part = createMoveDrag({ x: 230, y: 110 }, "icon")!;

    part.move({ x: 240, y: 110 }, NONE);
    part.end();

    expect(textdraws().map(({ own }) => own)).toEqual([undefined, undefined, undefined, ["position"]]);
  });

  it("should know how large it is once it was scaled whole, by a handle and by the numbers of its frame", () => {
    useDocumentStore.getState().select([], ["Button"]);
    changeFrame("Resize", { width: 500 });

    expect(copies().Button?.scale.x).toBeCloseTo(2, 1);
    expect(copies().Button?.scale.y).toBe(1);

    const drag = createScaleDrag({ x: 500, y: 150 }, EHandle.BOTTOM)!;

    drag.move({ x: 500, y: 200 }, NONE);
    drag.end();

    expect(copies().Button?.scale.y).toBeCloseTo(2, 1);
    expect(textdraws().every(({ own }) => own === undefined)).toBe(true);
  });

  it("should be a copy when it is duplicated, and when a copy of it is dragged away", () => {
    useDocumentStore.getState().select([], ["Button"]);
    duplicateCommand.run();

    expect(toNest()).toEqual(["a", { Button: ["back", "label", { art: ["icon"] }] }, { "Button 2": ["back2", "label2", { "art 2": ["icon2"] }] }]);
    expect(textdraws().slice(4).map(({ part }) => part)).toEqual(["back", "label", "icon"]);
    expect(copies()["Button 2"]).toMatchObject({ prefab: "p1", without: [], place: { x: copies().Button!.place.x + (textdraws()[4]!.position.x - textdraws()[1]!.position.x) } });

    useDocumentStore.getState().select([], ["Button"]);

    const drag = createMoveDrag({ x: 10, y: 110 }, "back")!;

    drag.move({ x: 60, y: 110 }, { ...NONE, alt: true });
    drag.end();

    expect(copies()["Button 3"]?.place).toEqual({ x: copies().Button!.place.x + 50, y: copies().Button!.place.y });
  });

  it("should leave a part that is duplicated in it by itself a part of nothing, and what is hidden out of a copy of it", () => {
    useDocumentStore.getState().select(["label"]);
    duplicateCommand.run();

    expect(textdraws().map(({ name, part }) => [name, part])).toEqual([["a", undefined], ["back", "back"], ["label", "label"], ["label2", undefined], ["icon", "icon"]]);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().setHidden(["icon"], true);
    useDocumentStore.getState().select([], ["Button"]);

    const drag = createMoveDrag({ x: 10, y: 110 }, "back")!;

    drag.move({ x: 60, y: 110 }, { ...NONE, alt: true });
    drag.end();

    expect(copies()["Button 2"]?.without).toEqual(["icon"]);
  });

  it("should be a copy where it is pasted, in this project and in another", async () => {
    giveClipboard();
    useDocumentStore.getState().select([], ["Button"]);
    await copySelection();
    useProjectStore.setState({ id: "another" });
    useDocumentStore.getState().open(nest("x"));
    await pasteFromClipboard();

    const [, back] = textdraws();

    expect(copies().Button).toMatchObject({ prefab: "p1", version: 1000, place: { x: PREFAB.origin.x + back!.position.x, y: back!.position.y } });
    expect(textdraws().map(({ part }) => part)).toEqual([undefined, "back", "label", "icon"]);

    await pasteFromClipboard();

    const moved = textdraws().find(({ name }) => name === "back2")!.position.x - textdraws().find(({ name }) => name === "back")!.position.x;

    expect(copies()["Button 2"]?.place.x).toBe(copies().Button!.place.x + moved);
  });

  it("should leave what is locked out of what is cut, and be without that where it is pasted", async () => {
    giveClipboard();
    useDocumentStore.getState().setLocked(["icon"], true);
    useDocumentStore.getState().select([], ["Button"]);
    await cutSelection();

    expect(copies().Button?.without).toEqual(["back", "label"]);

    await pasteFromClipboard();

    expect(copies()["Button 2"]?.without).toEqual(["icon"]);
  });

  it("should stay the copy it is under another name, and be none once it is taken apart", () => {
    giveGroupName("Button", "Buy");

    expect(copies().Buy).toMatchObject({ prefab: "p1", isArranged: false });

    useDocumentStore.getState().select([], ["Buy"]);
    ungroupSelection();

    expect(copies()).toEqual({});
    expect(textdraws().every(({ part }) => part === undefined)).toBe(true);
  });
});

describe("a copy in a document that somebody wrote", () => {
  const GOLDEN = { ...PREFAB, document: { ...PREFAB.document, palettes: [SHOP], textdraws: PREFAB.document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, ...GILDED } : textdraw) } };
  const write = (change: Partial<ITextDraw>): IDocument => {
    const document = editCopies(nest("a"), GOLDEN, 0);

    return { ...document, palettes: [SHOP], textdraws: document.textdraws.map(textdraw => textdraw.part === "label" ? { ...textdraw, ...change } : textdraw) };
  };
  const readOwn = (document: IDocument): ReadonlyArray<unknown> => claimCopies(document).textdraws.flatMap(({ own, part }) => own === undefined ? [] : [[part, own]]);

  beforeEach(() => {
    knowPrefabs(GOLDEN);
  });

  it("should have for its own what it says otherwise than the prefab", () => {
    expect(readOwn(write({ text: "Buy", color: 0xFF0000FF, named: undefined }))).toEqual([["label", ["text", "color"]]]);
    expect(readOwn(write({}))).toEqual([]);
  });

  it("should have nothing for its own that only goes by another id, or by the color a palette had then", () => {
    const bank = { palette: "bank", color: "gold" };

    expect(readOwn(write({ named: { color: bank } }))).toEqual([]);
    expect(readOwn(write({ color: 0xFFD700FF, named: { color: bank } }))).toEqual([]);
  });

  it("should say nothing of one that is as another version of the prefab, or is not meant", () => {
    const document = write({ text: "Buy" });

    expect(claimCopies(document, () => false).textdraws.some(({ own }) => own !== undefined)).toBe(false);
    knowPrefabs(revisePrefab(GOLDEN, "back", { color: 5 }));
    expect(claimCopies(document)).toBe(document);
  });
});

describe("a copy in a prefab that is edited", () => {
  const { groups: inside, textdraws: buttons } = createCopyContent(PREFAB);
  const card = { ...makePrefab("p2", "Card"), document: { ...insertTextDraws(nest("x"), buttons, inside)[0], name: "Card" } };

  beforeEach(() => {
    knowPrefabs(PREFAB, card);
    useProjectStore.setState({ id: "p1", prefab: { version: 1000, shaped: 1000, origin: { x: 0, y: 0 } } });
    useDocumentStore.getState().open(PREFAB.document);
  });

  it("should be told from one that would put the prefab in itself", () => {
    expect(isPlaceable("p1")).toBe(false);
    expect(isPlaceable("p2")).toBe(false);
    expect(isPlaceable("p3")).toBe(true);
    expect(["p1", "p2", "p3"].map(explainUnplaceable)).toEqual(["Cannot be in itself", "Holds this prefab", null]);

    useProjectStore.setState({ prefab: null });

    expect(isPlaceable("p1")).toBe(true);
  });

  it("should be a plain group then, however it came there", () => {
    const { groups, textdraws: parts } = createCopyContent(card);

    useDocumentStore.getState().change("Paste", document => insertTextDraws(document, parts, groups)[0]);

    expect(copies()).toEqual({});
    expect(toNest().at(-1)).toHaveProperty("Card");
  });
});
