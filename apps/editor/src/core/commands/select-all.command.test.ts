import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { editNest } from "../../test/groups.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { selectAllCommand } from "./select-all.command.ts";



/**
 * @description
 * Add a TextDraw to the store's document
 *
 * @param id - The id of the TextDraw, which its name is made from
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

describe("the select all command", () => {
  it("should not be available in a document without TextDraws", () => {
    expect(selectAllCommand.isAvailable()).toBe(false);
  });

  it("should be available while a TextDraw is not selected", () => {
    add("a");
    add("b");

    expect(selectAllCommand.isAvailable()).toBe(true);

    useDocumentStore.getState().select(["a"]);

    expect(selectAllCommand.isAvailable()).toBe(true);
  });

  it("should not be available once every TextDraw is selected", () => {
    add("a");
    add("b");
    useDocumentStore.getState().select(["a", "b"]);

    expect(selectAllCommand.isAvailable()).toBe(false);
  });

  it("should select every TextDraw, in the order the document has them", () => {
    add("a");
    add("b");
    add("c");
    useDocumentStore.getState().select(["c"]);

    selectAllCommand.run();

    expect(useDocumentStore.getState().selection).toEqual(["a", "b", "c"]);
  });

  it("should select what is found from the list of layers while something is searched for there, and everything from anywhere else", () => {
    const list = document.createElement("div");

    list.tabIndex = 0;
    list.dataset.layerList = "";
    document.body.append(list);
    add("buy1");
    add("price");
    add("buy2");
    useLayersStore.getState().search(useProjectStore.getState().id, "buy");
    list.focus();
    selectAllCommand.run();

    expect(useDocumentStore.getState().selection).toEqual(["buy1", "buy2"]);
    expect(selectAllCommand.isAvailable()).toBe(false);

    list.remove();

    expect(selectAllCommand.isAvailable()).toBe(true);

    selectAllCommand.run();

    expect(useDocumentStore.getState().selection).toEqual(["buy1", "price", "buy2"]);
  });

  it("should select what is beside what is selected in a group, and everything with the next press", () => {
    editNest("a", { Card: ["b", { Buttons: ["c", "d"] }, "e"] });
    useDocumentStore.getState().setLocked(["e"], true);
    selectUnits([toTextDrawUnit("b")]);
    selectAllCommand.run();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("b"), toGroupUnit("Buttons")]);
    expect(selectAllCommand.isAvailable()).toBe(true);

    selectAllCommand.run();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toGroupUnit("Card")]);
    expect(selectAllCommand.isAvailable()).toBe(false);
  });

  it("should select what is beside each in its group where several groups were gone into, and everything where something is in none", () => {
    editNest("a", { Card: ["b", "c"] }, { Icon: ["d", { Star: ["e", "f"] }] });
    selectUnits([toTextDrawUnit("c"), toTextDrawUnit("e")]);
    selectAllCommand.run();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("b"), toTextDrawUnit("c"), toTextDrawUnit("e"), toTextDrawUnit("f")]);

    selectUnits([toTextDrawUnit("d"), toTextDrawUnit("e")]);
    selectAllCommand.run();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("d"), toGroupUnit("Star")]);

    selectUnits([toTextDrawUnit("d"), toTextDrawUnit("a")]);
    selectAllCommand.run();

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toGroupUnit("Card"), toGroupUnit("Icon")]);
  });

  it("should record no step", () => {
    add("a");

    const { history } = useDocumentStore.getState();

    selectAllCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should leave a field to select its own text", () => {
    expect(selectAllCommand.whileTyping).toBe(false);
  });
});
