import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { countArranged, readAlignTarget, readArranged } from "./arrange.helper.ts";



describe("what the commands arrange", () => {
  beforeEach(() => {
    ["a", "b", "c", "d"].forEach(id => addSprite(id, 100, 100));
    useDocumentStore.getState().select(["c", "b", "a"]);
  });

  it("should be the selected TextDraws in the order of the document", () => {
    expect(readArranged().map(textdraw => textdraw.id)).toEqual(["a", "b", "c"]);
    expect(countArranged()).toBe(3);
  });

  it("should leave out what is hidden and what is locked", () => {
    useDocumentStore.getState().setHidden(["a"], true);
    useDocumentStore.getState().setLocked(["b"], true);

    expect(readArranged().map(textdraw => textdraw.id)).toEqual(["c"]);
    expect(countArranged()).toBe(1);
  });

  it("should be aligned to what the settings say", () => {
    expect(readAlignTarget()).toBe(EAlignTarget.SELECTION);

    useSettingsStore.getState().setCanvas({ alignTo: EAlignTarget.SCREEN });

    expect(readAlignTarget()).toBe(EAlignTarget.SCREEN);
  });
});
