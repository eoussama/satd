import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { editNest, nest, toNest } from "../../test/groups.ts";
import { toRows } from "../../test/menu.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { PIECE_TITLES } from "../consts/piece.const.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { listChangeItems, listPrefabItems } from "./prefab.helper.ts";
import { ROOT_PAGE } from "./root.helper.ts";



const BUTTON = makePrefab();

/**
 * @description
 * List what the menu finds
 *
 * @param text - What is typed
 * @returns What each row is called
 */
function find(text: string): Array<string> {
  return toRows(ROOT_PAGE.list(text)).map(({ title }) => title);
}

describe("the prefabs in the command menu", () => {
  beforeEach(() => {
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText: vi.fn(async () => {}) } });
    knowPrefabs(BUTTON, makePrefab("p2", "Card"));
    editNest();
  });

  it("should each be put on the canvas by its name", () => {
    expect(find("card")[0]).toBe("Card");

    listPrefabItems().find(({ id }) => id === "prefab:p2")?.run?.();

    expect(toNest()).toEqual([{ Card: ["back", "label", { art: ["icon"] }] }]);
  });

  it("should have everything that is done with one", () => {
    expect(listPrefabItems().slice(9, 14).map(({ title }) => title)).toEqual(["Edit the original of Button", "Rename Button", "Save Button to a file", "Copy Button as text", "Delete the prefab Button"]);

    for (const typed of ["edit button", "rename button", "save button to a file", "copy button as text", "delete the prefab button", "import prefabs"]) {
      expect(find(typed).join().toLowerCase()).toContain(typed.replace("edit button", "edit the original of button"));
    }
  });

  it("should have them all on a list of their own", () => {
    const list = toRows(ROOT_PAGE.list("")).find(({ id }) => id === "list:prefabs");

    expect(list?.value).toBe("9");
    expect(toRows(list!.open!().list("")).map(({ title }) => title)).toEqual([...Object.values(PIECE_TITLES), "Button", "Card"]);
  });

  it("should have what comes ready-made by its name and by what else people call it, and put it on the canvas", () => {
    for (const [typed, title] of [["window", "Window"], ["dialog", "Window"], ["health", "Progress bar"], ["fade", "Gradient"], ["border", "Frame"], ["ring", "Radial progress"], ["rounded", "Rounded rectangle"]] as const) {
      expect(find(typed)).toContain(title);
    }

    listPrefabItems().find(({ id }) => id === "piece:bar")?.run?.();
    expect(toNest()).toEqual([{ "Progress bar": ["bar_back", "bar_fill"] }]);
    expect(listPrefabItems().find(({ id }) => id === "piece:button")?.value).toBe("7 TextDraws");
  });

  it("should say why one cannot be put into itself", () => {
    useProjectStore.setState({ id: "p1", prefab: { version: 1, shaped: 1, origin: { x: 0, y: 0 } } });

    expect(listPrefabItems().find(({ id }) => id === "prefab:p1")?.problem).toBe("Cannot be in itself");
    expect(listPrefabItems().find(({ id }) => id === "prefab:edit:p1")?.problem).toBe("It is open");
  });

  it("should put back each thing that was changed on the copy that is selected", () => {
    editCopies(nest("a"), BUTTON, 0);
    useDocumentStore.getState().change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "label" ? { ...textdraw, text: "Mine" } : textdraw) }));

    expect(listChangeItems()).toEqual([]);

    selectUnits([toGroupUnit("Button")]);

    expect(find("put back text")).toContain("Put back text of label");

    listChangeItems()[0]?.run?.();

    expect(useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === "label")?.text).toBe("Button");
    expect(listChangeItems()).toEqual([]);
  });
});
