import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { editNest } from "../../test/groups.ts";
import { addSprite } from "../../test/pointer.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { readSelectable, readSelectableUnits, readUnlocked, readUnlockedPicked } from "./locked.helper.ts";



describe("what a lock keeps", () => {
  beforeEach(() => {
    addSprite("a", 10, 10);
    addSprite("b", 200, 40);
    addSprite("c", 300, 90);
    addSprite("d", 400, 90);
    useDocumentStore.getState().setLocked(["b"], true);
    useDocumentStore.getState().setHidden(["d"], true);
  });

  it("should tell the selected TextDraws that can be changed, in the order they were selected", () => {
    useDocumentStore.getState().select(["c", "b", "a"]);

    expect(readUnlocked()).toEqual(["c", "a"]);
  });

  it("should tell what everything is selected with, in the order of the document", () => {
    expect(readSelectable()).toEqual(["a", "c"]);
  });

  describe("of a group", () => {
    beforeEach(() => {
      editNest("a", { Card: ["b", "c"] }, { Shut: ["d", { Deep: ["e"] }] });
      useDocumentStore.getState().setLocked(["b", "d", "e"], true);
    });

    it("should let everything be selected with a group that has one in it that is not locked", () => {
      expect(readSelectableUnits()).toEqual([toTextDrawUnit("a"), toGroupUnit("Card")]);
      expect(readSelectableUnits("Card")).toEqual([toTextDrawUnit("c")]);
      expect(readSelectableUnits("Shut")).toEqual([]);
    });

    it("should let a group go elsewhere in the order whole, unless all of it is locked", () => {
      selectUnits([toGroupUnit("Card"), toGroupUnit("Shut"), toTextDrawUnit("a")]);

      expect(readUnlockedPicked()).toEqual({ groups: ["Card"], textdraws: ["a"] });
      expect(readUnlocked()).toEqual(["c", "a"]);
    });
  });

  describe("every command that changes what is selected", () => {
    const changes = COMMANDS.filter(({ id, group }) => id === ECommand.DELETE || id === ECommand.CUT || id === ECommand.TOGGLE_SCOPE || (group === ECommandGroup.ARRANGE && id !== ECommand.TOGGLE_ALIGN_TARGET));

    it("should leave a locked TextDraw as it is, and change what is selected with it", () => {
      const { history } = useDocumentStore.getState();
      const [, locked] = history.present.state.textdraws;

      for (const command of changes) {
        useDocumentStore.getState().select(["a", "b", "c"]);
        command.run();

        const { textdraws } = useDocumentStore.getState().history.present.state;

        expect(textdraws.find(({ id }) => id === "b"), command.title).toBe(locked);
        useDocumentStore.setState({ history });
      }
    });

    it("should not be available where all that is selected is locked", () => {
      useDocumentStore.getState().select(["b"]);

      expect(changes.filter(command => command.isAvailable()).map(command => command.title)).toEqual([]);
    });
  });
});
