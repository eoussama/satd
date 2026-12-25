import { undoLabel } from "@satd/history";
import { createTextDraw, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { getNextScope, toggleScopeCommand } from "./toggle-scope.command.ts";



/**
 * @description
 * Read the scope of each TextDraw of the store's document
 *
 * @returns The scopes, in the order of the document
 */
function scopes(): Array<number> {
  return useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.scope);
}

describe("the change scope command", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "a" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "b" })));
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "p", name: "p", scope: EScope.PLAYER })));
  });

  it("should be available while something is selected", () => {
    expect(toggleScopeCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(toggleScopeCommand.isAvailable()).toBe(true);
  });

  it("should make global TextDraws a player's own, as one step that says so", () => {
    useDocumentStore.getState().select(["a", "b"]);

    expect(getNextScope()).toBe(EScope.PLAYER);

    toggleScopeCommand.run();

    expect(scopes()).toEqual([EScope.PLAYER, EScope.PLAYER, EScope.PLAYER]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Make per-player");
  });

  it("should make a player's own TextDraws global", () => {
    useDocumentStore.getState().select(["p"]);

    expect(getNextScope()).toBe(EScope.GLOBAL);

    toggleScopeCommand.run();

    expect(scopes()).toEqual([EScope.GLOBAL, EScope.GLOBAL, EScope.GLOBAL]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Make global");
  });

  it("should make them all global when some are and some are not", () => {
    useDocumentStore.getState().select(["a", "p"]);
    toggleScopeCommand.run();

    expect(scopes()).toEqual([EScope.GLOBAL, EScope.GLOBAL, EScope.GLOBAL]);
  });

  it("should leave the order of the document and the selection as they are", () => {
    useDocumentStore.getState().select(["a"]);
    toggleScopeCommand.run();

    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["a", "b", "p"]);
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });
});
