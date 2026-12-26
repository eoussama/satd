import { createTextDraw, EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { TOGGLE_HIDDEN_SCOPE_COMMANDS } from "./toggle-hidden-scope.command.ts";



describe("the commands that hide a scope", () => {
  it("should be one for each, named by what it hides", () => {
    expect(TOGGLE_HIDDEN_SCOPE_COMMANDS.map(({ id, title }) => [id, title])).toEqual([
      [ECommand.TOGGLE_HIDDEN_GLOBAL, "Hide global TextDraws"],
      [ECommand.TOGGLE_HIDDEN_PLAYER, "Hide per-player TextDraws"],
    ]);
  });

  it("should be available while the scope has TextDraws, and on once they are all hidden", () => {
    const [global, player] = TOGGLE_HIDDEN_SCOPE_COMMANDS;

    expect([global?.isAvailable(), player?.isAvailable()]).toEqual([false, false]);

    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "a", scope: EScope.PLAYER })));

    expect([global?.isAvailable(), player?.isAvailable(), player?.isActive?.()]).toEqual([false, true, false]);

    player?.run();

    expect([...useDocumentStore.getState().hidden]).toEqual(["a"]);
    expect(player?.isActive?.()).toBe(true);
  });
});
