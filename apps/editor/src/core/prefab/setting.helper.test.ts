import type { IDocument, ISetting, ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw, EPieceKind, findSetting, listTakers } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { nest } from "../../test/groups.ts";
import { putPiece } from "../../test/pieces.ts";
import { editPrefabAlone, makeCard, onPiece, onTextDraw } from "../../test/settings.ts";
import { KINDS } from "../consts/kind.const.ts";
import { offerPiece } from "./offer.helper.ts";
import { addSettingOn, describeTakers, dropSetting, hasSettings, letGoOn, listOthers, listOwnTargets, listPlaces, nameSetting, readTaken, renameSetting, selectTakers, shiftSetting, takeSettingOn } from "./setting.helper.ts";
import { changeTarget, toStepped, toValue } from "./target.helper.ts";



/**
 * @description
 * Read the document of the project that is on
 *
 * @returns The document
 */
function read(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Find a setting of the prefab that is on
 *
 * @param id - Its id
 * @returns The setting
 */
function setting(id: string): ISetting {
  return findSetting(read(), id)!;
}

/**
 * @description
 * Find TextDraws of the prefab that is on
 *
 * @param ids - Their ids
 * @returns The TextDraws
 */
function find(...ids: ReadonlyArray<string>): Array<ITextDraw> {
  return read().textdraws.filter(({ id }) => ids.includes(id));
}

/**
 * @description
 * Tell what the step was called that was made last
 *
 * @returns Its name
 */
function label(): string | null {
  return undoLabel(useDocumentStore.getState().history);
}

describe("the settings of a prefab on its tab", () => {
  beforeEach(() => {
    editPrefabAlone(makeCard());
  });

  it("should be there in a prefab alone", () => {
    expect(hasSettings()).toBe(true);

    useProjectStore.setState({ prefab: null });
    expect(hasSettings()).toBe(false);
  });

  it("should be made of a part, under the name it is given, and have a number behind one that is taken", () => {
    const places = listPlaces(read(), find("title"), "color");

    expect(nameSetting(read(), places)).toBe("Text color");
    expect(addSettingOn(places, "  ")).toBe(false);
    expect(addSettingOn(places, " Accent ")).toBe(true);
    expect(setting("accent_2")).toMatchObject({ name: "Accent 2", kind: "color", value: find("title")[0]?.color });
    expect(label()).toBe("Add Accent 2");
    expect(readTaken(read(), places)?.id).toBe("accent_2");
  });

  it("should be called by what they are of until somebody gives them a name", () => {
    const sprite = createTextDraw({ id: "icon", name: "icon", ...KINDS.sprite.init });
    const document = { ...read(), textdraws: [...read().textdraws, sprite] };
    const names = (["text", "color", "boxColor", "backgroundColor"] as const).map(field => nameSetting(document, [onTextDraw("title", field)]));

    expect(names).toEqual(["Text", "Text color", "Box color", "Outline color"]);
    expect(nameSetting(document, [onTextDraw("icon", "color")])).toBe("Color");
    expect(nameSetting(document, [onPiece("bar", "background")])).toBe("Background");
    expect(nameSetting({ ...document, settings: [{ ...setting("name"), name: "Text color" }] }, [onTextDraw("title", "color")])).toBe("Text color 2");
  });

  it("should be taken where what is ready-made is set, for a part that has it from there, and by the part where that was changed by hand", () => {
    expect(listPlaces(read(), find("button_fill", "button_label", "price"), "color")).toEqual([onPiece("button", "color"), onPiece("button", "text-color"), onTextDraw("price", "color")].toSorted((first, second) => ["price", "button"].indexOf(first.id) - ["price", "button"].indexOf(second.id)));
    expect(listPlaces(read(), find("button_label"), "text")).toEqual([onPiece("button", "text")]);
    expect(listPlaces(read(), find("button_fill"), "text")).toEqual([]);
    expect(listPlaces(read(), find("button_fill").map(textdraw => ({ ...textdraw, own: ["color"] as const })), "color")).toEqual([onTextDraw("button_fill", "color")]);
  });

  it("should be taken by something else as well, which has the value then, and be let go of with what it has", () => {
    const places = listPlaces(read(), find("title"), "color");

    expect(listOthers(read(), "color", null).map(({ id }) => id)).toEqual(["accent"]);
    expect(describeTakers(read(), "accent")).toBe("Used in 3 places");

    takeSettingOn(places, setting("accent"));
    expect(label()).toBe("Take Accent");
    expect(find("title")[0]?.color).toBe(0xF2C14EFF);
    expect(describeTakers(read(), "accent")).toBe("Used in 4 places");
    expect(listOthers(read(), "color", readTaken(read(), places))).toEqual([]);

    letGoOn(places, setting("accent"));
    expect(label()).toBe("Let go of Accent");
    expect(find("title")[0]?.color).toBe(0xF2C14EFF);
    expect(readTaken(read(), places)).toBeNull();
    expect(describeTakers(read(), "name")).toBe("Used in 1 place");
  });

  it("should be told of several only where all of them take the same", () => {
    expect(readTaken(read(), listPlaces(read(), find("price", "button_fill"), "color"))?.id).toBe("accent");
    expect(readTaken(read(), listPlaces(read(), find("price", "title"), "color"))).toBeNull();
  });

  it("should be called otherwise, moved and taken out, each as one step", () => {
    renameSetting(setting("accent"), "Main color");
    expect([setting("accent").name, label()]).toEqual(["Main color", "Rename Accent"]);

    renameSetting(setting("accent"), " ");
    renameSetting(setting("accent"), "Main color");
    renameSetting(setting("accent"), "Name");
    expect(setting("accent").name).toBe("Name 2");

    shiftSetting(setting("accent"), -1);
    expect(label()).toBe("Move Name 2");
    expect(read().settings?.map(({ id }) => id)).toEqual(["name", "accent", "price", "stock", "corner"]);

    dropSetting(setting("accent"));
    expect(label()).toBe("Remove Name 2");
    expect(read().settings?.map(({ id }) => id)).toEqual(["name", "price", "stock", "corner"]);
    expect(find("price")[0]?.color).toBe(0xF2C14EFF);
  });

  it("should select what takes one, what is ready-made as one", () => {
    selectTakers(setting("accent"));

    const { selectedGroups, selection } = useDocumentStore.getState();

    expect([...selectedGroups].toSorted()).toEqual(["bar", "button"]);
    expect(selection).toContain("price");
    expect(selection).not.toContain("title");
  });

  it("should be changed from their own row, with the letter and the limits of what takes a number", () => {
    const target = (id: string): ReturnType<typeof listOwnTargets>[number] => listOwnTargets(read()).find(other => other.setting.id === id)!;

    expect(target("stock").number).toEqual({ label: "%", step: 1, min: 0, max: 100, integer: false });
    expect(target("corner").number).toMatchObject({ label: "R", max: 224 });

    changeTarget(target("accent"), toValue(5));
    expect([label(), find("price")[0]?.color]).toEqual(["Change Accent", 5]);

    changeTarget(target("stock"), toStepped(target("stock").number, 40));
    expect(setting("stock").value).toBe(100);
    expect(listTakers(read()).find(({ id }) => id === "bar")?.value).toBe(100);
  });
});

describe("a prefab that is made of something ready-made", () => {
  it("should have what is set on that as its settings, but for what is one of a few", () => {
    const names = (kind: Parameters<typeof putPiece>[1], values = {}): ReadonlyArray<string> | undefined => offerPiece(putPiece(createDocument({ name: "x" }), kind, values)).settings?.map(({ name }) => name);

    expect(names(EPieceKind.BUTTON)).toEqual(["Text", "Text color", "Color", "Corner"]);
    expect(names(EPieceKind.BAR)).toEqual(["Full", "Color", "Background", "Border"]);
    expect(names(EPieceKind.GRADIENT)).toEqual(["From", "To", "Steps"]);
    expect(names(EPieceKind.WINDOW)).toEqual(["Title", "Title color", "Bar color", "Bar height", "Color", "Corner"]);
    expect(names(EPieceKind.RADIAL)).toEqual(["Full", "Thickness", "Color", "Background", "Middle", "Text color"]);
  });

  it("should have none where there is anything else in it", () => {
    const document = putPiece(nest("a"), EPieceKind.BUTTON);

    expect(offerPiece(document)).toBe(document);
    expect(offerPiece(putPiece(putPiece(createDocument({ name: "x" }), EPieceKind.BUTTON), EPieceKind.BAR))).not.toHaveProperty("settings");
    expect(offerPiece(nest({ button: ["a"] }))).not.toHaveProperty("settings");
  });
});
