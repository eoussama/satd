import { EOwnField } from "@satd/model";
import { ECopyChange } from "@satd/prefab";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { nest } from "../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab } from "../../test/prefabs.ts";
import { removeTextDraws } from "../document/document.helper.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { readCopies } from "./copies.helper.ts";
import { describeChanges } from "./describe.helper.ts";



/**
 * @description
 * Say what was changed on the copy that is selected
 *
 * @returns Each change, as what it was changed on and what about it
 */
function say(): Array<string> {
  return describeChanges(useDocumentStore.getState().history.present.state, readCopies()[0]!).map(({ subject, what }) => `${subject}: ${what}`);
}

describe("what was changed on a copy, in words", () => {
  beforeEach(() => {
    knowPrefabs(makePrefab());
    editCopies(nest("a"), makePrefab(), 0, 200);
    selectUnits([toGroupUnit("Button 2")]);
  });

  it("should be nothing on one that is as the prefab", () => {
    expect(say()).toEqual([]);
  });

  it("should go by the name a part has in the document, and by the one it has in the prefab where it was taken out", () => {
    const { change } = useDocumentStore.getState();

    change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === "label2" ? { ...textdraw, text: "Buy", preview: { ...textdraw.preview, model: 411 } } : textdraw) }));
    change("Delete", document => removeTextDraws(document, ["icon2"]));

    expect(say()).toEqual(["label2: Text", "label2: Model", "icon: Taken out"]);
  });

  it("should say what is of the copy as a whole without a name", () => {
    useDocumentStore.getState().change("Scale", document => ({ ...document, groups: document.groups.map(group => group.copy === undefined ? group : { ...group, copy: { ...group.copy, scale: { x: 2, y: 1 }, isArranged: true } }) }));

    expect(say()).toEqual([": Order of what is in it", ": Size"]);
  });

  it("should tell each from the others by a key", () => {
    useDocumentStore.getState().change("Paint", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === "label2" ? { ...textdraw, color: 5 } : textdraw) }));

    expect(describeChanges(useDocumentStore.getState().history.present.state, readCopies()[0]!)[0]).toMatchObject({ change: { kind: ECopyChange.FIELD, part: "label", field: EOwnField.COLOR }, key: expect.any(String) });
  });
});
