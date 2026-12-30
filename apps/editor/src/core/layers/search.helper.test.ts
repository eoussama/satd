import { createDocument, createTextDraw, EFont, EScope } from "@satd/model";
import { afterEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { nest } from "../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { findLayers, readFoundInList, readLayerSearch } from "./search.helper.ts";



const TEXTDRAWS = [
  createTextDraw({ id: "panel", name: "panel", text: "_", useBox: true }),
  createTextDraw({ id: "car", name: "card2_look", font: EFont.PREVIEW, preview: { model: 560 } }),
  createTextDraw({ id: "guard", name: "guard", font: EFont.PREVIEW, scope: EScope.PLAYER, preview: { model: 71 } }),
  createTextDraw({ id: "crate", name: "crate", font: EFont.PREVIEW, preview: { model: 1337 } }),
  createTextDraw({ id: "own", name: "own", font: EFont.PREVIEW, preview: { model: 20001 } }),
  createTextDraw({ id: "logo", name: "Logo", font: EFont.SPRITE, text: "LD_SPAC:white" }),
  createTextDraw({ id: "price", name: "card2_price", text: "~g~$48,000 pr\u00EAt" }),
  createTextDraw({ id: "buy", name: "card2_buy", text: "BUY", selectable: true }),
];

/**
 * @description
 * List what is found for a search
 *
 * @param search - What is searched for
 * @returns The ids, in the order of the document
 */
function found(search: string): ReadonlyArray<string> {
  return [...findLayers(createDocument({ name: "Shop", textdraws: TEXTDRAWS }), search)?.textdraws ?? []];
}

describe("searching the list of layers", () => {
  it("should search for nothing while nothing is typed, which is not the same as finding nothing", () => {
    const document = createDocument({ name: "Shop", textdraws: TEXTDRAWS });

    expect(findLayers(document, "")).toBeNull();
    expect(findLayers(document, "  ")).toBeNull();
    expect(findLayers(document, "speedometer")).toEqual({ textdraws: new Set(), groups: new Set() });
  });

  it("should find by a part of the name, in any letter case", () => {
    expect(found("CARD2")).toEqual(["car", "price", "buy"]);
    expect(found("_pri")).toEqual(["price"]);
  });

  it("should find by what the text says, with or without the accents of it", () => {
    expect(found("48,000")).toEqual(["price"]);
    expect(found("pret")).toEqual(["price"]);
    expect(found("pr\u00EAt")).toEqual(["price"]);
  });

  it("should find by the texture of a sprite, and by the name and the number of a model", () => {
    expect(found("ld_spac")).toEqual(["logo"]);
    expect(found("sultan")).toEqual(["car"]);
    expect(found("560")).toEqual(["car"]);
  });

  it("should find what has every word of it, wherever each is", () => {
    expect(found("card2 48")).toEqual(["price"]);
    expect(found("48 card2")).toEqual(["price"]);
    expect(found("card2 speedometer")).toEqual([]);
  });

  it.each([
    ["text", ["price", "buy"]],
    ["box", ["panel"]],
    ["sprite", ["logo"]],
    ["picture", ["logo"]],
    ["model", ["car", "guard", "crate", "own"]],
    ["vehicle", ["car"]],
    ["skin", ["guard", "own"]],
    ["object", ["crate"]],
  ])("should find by the kind under the word %s that people use for it", (word, ids) => {
    expect(found(word)).toEqual(ids);
  });

  it("should find a car as a car, beside whatever has that in its name", () => {
    expect(found("car")).toEqual(["car", "price", "buy"]);
    expect(found("cars")).toEqual(["car"]);
  });

  it("should find by the start of such a word and by several of a kind, but not by its first letters, which every name has", () => {
    expect(found("rect")).toEqual(["panel"]);
    expect(found("boxes")).toEqual(["panel"]);
    expect(found("pictures")).toEqual(["logo"]);
    expect(found("textu")).toEqual(["logo"]);
    expect(found("texts")).toEqual(["price", "buy"]);
    expect(found("bo")).toEqual([]);
  });

  it("should find a group by its name and as a group, and not by what is in it", () => {
    const groups = [{ id: "g", name: "Pr\u00EAt window", group: null }, { id: "none", name: "", group: "g" }];
    const document = createDocument({ name: "Shop", groups, textdraws: TEXTDRAWS.map(textdraw => ({ ...textdraw, group: textdraw.id === "panel" ? "none" : null })) });

    expect(findLayers(document, "pret window")).toEqual({ textdraws: new Set(), groups: new Set(["g"]) });
    expect(findLayers(document, "group")?.groups).toEqual(new Set(["g", "none"]));
    expect(findLayers(document, "panel")?.groups).toEqual(new Set());
    expect(findLayers(document, "panel")?.textdraws).toEqual(new Set(["panel"]));
  });

  it("should find a copy of a prefab by the name of that, whatever it is called itself, and as a prefab", () => {
    const { groups, textdraws } = editCopies(nest("a"), makePrefab(), 0);
    const document = { groups: groups.map(group => group.id === "Button" ? { ...group, name: "Buy" } : group), textdraws };

    expect(findLayers(document, "prefab")?.groups).toEqual(new Set());

    knowPrefabs(makePrefab());

    expect(findLayers(document, "prefab")?.groups).toEqual(new Set(["Button"]));
    expect(findLayers(document, "button")?.groups).toEqual(new Set(["Button"]));
    expect(findLayers(document, "group")?.groups).toEqual(new Set(["Button", "art"]));
  });

  it("should find what players can click by typing click", () => {
    expect(found("click")).toEqual(["buy"]);
    expect(found("clickable")).toEqual(["buy"]);
    expect(found("button")).toEqual(["buy"]);
    expect(found("click sprite")).toEqual([]);
  });
});

describe("what the list of layers of the project shows", () => {
  afterEach(() => document.body.replaceChildren());

  it("should be searched for what was typed in that project", () => {
    useLayersStore.getState().search("another", "buy");

    expect(readLayerSearch()).toBe("");

    useLayersStore.getState().search(useProjectStore.getState().id, "price");

    expect(readLayerSearch()).toBe("price");

    useProjectStore.setState({ id: "another" });

    expect(readLayerSearch()).toBe("buy");
  });

  it("should be what is found while the list has the keys, and everything otherwise", () => {
    const list = document.createElement("div");

    list.tabIndex = 0;
    list.dataset.layerList = "";
    document.body.append(list);
    useDocumentStore.getState().change("Add", document => ({ ...document, textdraws: TEXTDRAWS }));
    useLayersStore.getState().search(useProjectStore.getState().id, "box");

    expect(readFoundInList()).toBeNull();

    list.focus();

    expect(readFoundInList()).toEqual({ textdraws: new Set(["panel"]), groups: new Set() });

    useLayersStore.getState().search(useProjectStore.getState().id, "");

    expect(readFoundInList()).toBeNull();
  });
});
