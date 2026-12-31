import type { IKnownPrefab } from "../types/prefab.type.ts";

import { undoLabel } from "@satd/history";
import { EOwnField } from "@satd/model";
import { ECopyChange } from "@satd/prefab";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { nest, toNest } from "../../test/groups.ts";
import { editCopies, knowPrefabs, makePrefab, revisePrefab } from "../../test/prefabs.ts";
import { explainCommand } from "../command-menu/reason.helper.ts";
import { findCommand, runCommand } from "../commands/command.helper.ts";
import { removeTextDraws } from "../document/document.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { listMeantBehind, listMeantOwn, putBackOn, readCopies, readOriginal } from "./copies.helper.ts";



const BUTTON = makePrefab();

/**
 * @description
 * Give the TextDraws of a name another text
 *
 * @param name - The name
 * @param text - The text
 */
function say(name: string, text: string): void {
  useDocumentStore.getState().change("Set text", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.name === name ? { ...textdraw, text } : textdraw) }));
}

/**
 * @description
 * Read what the labels say
 *
 * @returns The texts, in the order of the document
 */
function labels(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.filter(({ part }) => part === "label").map(({ text }) => text);
}

/**
 * @description
 * Tell which id a group has
 *
 * @param name - What it is called
 * @returns The id
 */
function id(name: string): string {
  return useDocumentStore.getState().history.present.state.groups.find(group => group.name === name)!.id;
}

/**
 * @description
 * Make the next version of the button, with a badge in it that was not there before
 *
 * @returns The prefab
 */
function withBadge(): IKnownPrefab {
  const icon = BUTTON.document.textdraws.find(({ id }) => id === "icon")!;

  return { ...revisePrefab(BUTTON, "label", { text: "Press" }), document: { ...BUTTON.document, textdraws: [...BUTTON.document.textdraws, { ...icon, id: "badge", name: "badge", group: null }] } };
}

describe("the copies that are meant by what is selected", () => {
  beforeEach(() => {
    knowPrefabs(BUTTON);
    editCopies(nest("a"), BUTTON, 0, 200);
  });

  it("should be those that are selected as one, and the one around whatever else is, with those parts alone", () => {
    expect(readCopies()).toEqual([]);

    selectUnits([toGroupUnit("Button"), toGroupUnit(id("Button 2")), toTextDrawUnit("a")]);
    expect(readCopies().map(({ name, parts }) => [name, parts])).toEqual([["Button", null], ["Button 2", null]]);

    selectUnits([toTextDrawUnit("label"), toGroupUnit("art")]);
    expect(readCopies().map(({ name, parts }) => [name, [...parts!]])).toEqual([["Button", ["label", "art", "icon"]]]);

    selectUnits([toTextDrawUnit("a")]);
    expect(readCopies()).toEqual([]);
  });

  it("should be none of a prefab that is gone from this browser, whose copies are plain groups", () => {
    selectUnits([toGroupUnit("Button")]);
    usePrefabStore.getState().forget("p1");

    expect(readCopies()).toEqual([]);
    expect(runCommand(ECommand.MAKE_UNIQUE)).toBe(false);
  });

  it("should tell the one original they have", () => {
    const other = makePrefab("p2", "Card");

    selectUnits([toGroupUnit("Button"), toGroupUnit(id("Button 2"))]);
    expect(readOriginal()).toBe(BUTTON);

    knowPrefabs(other);
    editCopies(editCopies(nest(), BUTTON, 0), other, 300);
    selectUnits([toGroupUnit("Button"), toGroupUnit("Card")]);

    expect(readOriginal()).toBeNull();
  });

  it("should be brought up to date as one step, the others not", () => {
    selectUnits([toGroupUnit("Button")]);
    expect(runCommand(ECommand.UPDATE_COPY)).toBe(false);

    knowPrefabs(revisePrefab(BUTTON, "label", { text: "Press" }));

    expect(listMeantBehind().map(({ name }) => name)).toEqual(["Button"]);
    expect(runCommand(ECommand.UPDATE_COPY)).toBe(true);
    expect(labels()).toEqual(["Press", "Button"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Update Button");

    expect(runCommand(ECommand.UPDATE_COPIES)).toBe(true);
    expect(labels()).toEqual(["Press", "Press"]);
    expect(runCommand(ECommand.UPDATE_COPIES)).toBe(false);
  });

  it("should stay selected with what comes into them", () => {
    selectUnits([toGroupUnit("Button")]);
    knowPrefabs(withBadge());
    runCommand(ECommand.UPDATE_COPY);

    expect(toNest()[1]).toEqual({ Button: ["back", "label", { art: ["icon"] }, "badge"] });
    expect(getSelectedUnits()).toEqual([toGroupUnit("Button")]);
    expect(useDocumentStore.getState().selection).toContain("badge");
  });

  it("should stay hidden and locked as a whole with what comes into them, and show it where a part of them does", () => {
    const { setHidden, setLocked } = useDocumentStore.getState();

    selectUnits([toGroupUnit("Button")]);
    setHidden(useDocumentStore.getState().selection, true);
    setLocked(["back"], true);
    knowPrefabs(withBadge());
    runCommand(ECommand.UPDATE_COPIES);

    expect([...useDocumentStore.getState().hidden]).toEqual(["back", "label", "icon", "badge"]);
    expect([...useDocumentStore.getState().locked]).toEqual(["back"]);
  });

  it("should have what was changed on them put back, all of it or of the parts that are selected", () => {
    say("label", "Mine");
    say("back", "hud:arrow");
    selectUnits([toGroupUnit("Button")]);

    expect(listMeantOwn().map(([, changes]) => changes)).toEqual([[{ kind: ECopyChange.FIELD, part: "back", field: EOwnField.TEXT }, { kind: ECopyChange.FIELD, part: "label", field: EOwnField.TEXT }]]);

    selectUnits([toTextDrawUnit("label")]);

    expect(runCommand(ECommand.PUT_BACK)).toBe(true);
    expect(labels()).toEqual(["Button", "Button"]);
    expect(runCommand(ECommand.PUT_BACK)).toBe(false);

    selectUnits([toGroupUnit("Button")]);

    expect(listMeantOwn().map(([, changes]) => changes.length)).toEqual([1]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Put back");
  });

  it("should have one change put back, and what was taken out of one come back", () => {
    useDocumentStore.getState().change("Delete", document => removeTextDraws(document, ["icon"]));
    say("label", "Mine");
    selectUnits([toGroupUnit("Button")]);

    const [[meant, changes] = []] = listMeantOwn();

    expect(changes?.map(({ kind }) => kind)).toEqual([ECopyChange.FIELD, ECopyChange.WITHOUT]);

    putBackOn([[meant!, changes!.filter(({ kind }) => kind === ECopyChange.WITHOUT)]]);

    expect(toNest()[1]).toEqual({ Button: ["back", "label", { art: ["icon"] }] });
    expect(labels()).toEqual(["Mine", "Button"]);
  });

  it("should be brought up to date before anything is put back on them", () => {
    say("label", "Mine");
    knowPrefabs(revisePrefab(BUTTON, "back", { text: "hud:arrow" }));
    selectUnits([toGroupUnit("Button")]);

    expect(runCommand(ECommand.PUT_BACK)).toBe(false);

    runCommand(ECommand.UPDATE_COPY);

    expect(runCommand(ECommand.PUT_BACK)).toBe(true);
    expect(labels()).toEqual(["Button", "Button"]);
  });

  it("should stay as they are where the prefab here is older, or has nothing in it, and say so", () => {
    say("label", "Mine");
    selectUnits([toGroupUnit("Button")]);

    const said = (): string | null => runCommand(ECommand.PUT_BACK) ? null : explainCommand(findCommand(ECommand.PUT_BACK)!);

    knowPrefabs({ ...revisePrefab(BUTTON, "back", { text: "hud:arrow" }), version: BUTTON.version - 1 });
    expect(said()).toBe("The prefab here is older than this copy");

    knowPrefabs({ ...BUTTON, document: { ...BUTTON.document, groups: [], textdraws: [] } });
    expect(said()).toBe("There is nothing in the prefab");

    knowPrefabs(revisePrefab(BUTTON, "back", { text: "hud:arrow" }));
    expect(said()).toBe("It is brought up to date first");
    expect(labels()).toEqual(["Mine", "Button"]);

    knowPrefabs(BUTTON);
    expect(said()).toBeNull();
    expect(said()).toBe("Nothing was changed on it");
  });

  it("should be as the prefab in whatever version that is while the two have the same, and have what was changed put back at once", () => {
    selectUnits([toGroupUnit("Button")]);

    for (const version of [BUTTON.version - 1, BUTTON.version + 1]) {
      say("label", "Mine");
      knowPrefabs({ ...BUTTON, version, shaped: version });

      expect(listMeantBehind()).toEqual([]);
      expect(runCommand(ECommand.UPDATE_COPY)).toBe(false);
      expect(explainCommand(findCommand(ECommand.UPDATE_COPY)!)).toBe("It is up to date");
      expect(runCommand(ECommand.PUT_BACK)).toBe(true);
      expect(labels()).toEqual(["Button", "Button"]);
    }
  });

  it("should keep what was changed on what is locked, unless that is put back by itself", () => {
    say("label", "Mine");
    say("back", "hud:arrow");
    useDocumentStore.getState().setLocked(["label"], true);
    selectUnits([toGroupUnit("Button")]);
    runCommand(ECommand.PUT_BACK);

    expect(labels()).toEqual(["Mine", "Button"]);
    expect(runCommand(ECommand.PUT_BACK)).toBe(false);
    expect(explainCommand(findCommand(ECommand.PUT_BACK)!)).toBe("What was changed on it is locked");

    putBackOn([[readCopies()[0]!, [{ kind: ECopyChange.FIELD, part: "label", field: EOwnField.TEXT }]]]);

    expect(labels()).toEqual(["Button", "Button"]);
  });

  it("should be plain groups once they are made unique, which are drawn the same and follow nothing", () => {
    const before = useDocumentStore.getState().history.present.state.textdraws.map(({ position, text }) => ({ position, text }));

    selectUnits([toTextDrawUnit("label")]);

    expect(runCommand(ECommand.MAKE_UNIQUE)).toBe(true);

    const { groups, textdraws } = useDocumentStore.getState().history.present.state;

    expect(groups.map(({ copy, name }) => [name, copy !== undefined]).filter(([, is]) => is)).toEqual([["Button 2", true]]);
    expect(textdraws.map(({ position, text }) => ({ position, text }))).toEqual(before);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Make unique");
  });
});
