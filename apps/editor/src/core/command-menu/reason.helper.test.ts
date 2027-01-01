import type { TNest } from "../../test/groups.ts";

import { EFont, EPieceKind, MAX_GROUP_DEPTH } from "@satd/model";
import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editNest } from "../../test/groups.ts";
import { layGuides } from "../../test/guides.ts";
import { fillDocument } from "../../test/menu.ts";
import { editPiece } from "../../test/pieces.ts";
import { findCommand } from "../commands/command.helper.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { explainCommand, NOT_NOW } from "./reason.helper.ts";



/**
 * @description
 * Tell why a command cannot run now
 *
 * @param id - The id of the command
 * @returns The reason, or null when it can
 */
function explain(id: string): string | null {
  const command = findCommand(id);

  return command === null || command.isAvailable() ? null : explainCommand(command);
}

describe("why a command cannot run", () => {
  it("should be told for every command that cannot in an empty document", () => {
    const silent = COMMANDS.filter(command => explain(command.id) === NOT_NOW).map(command => command.title);

    expect(silent, "these commands say nothing of why they cannot run: tell why in reason.helper.ts").toEqual([]);
  });

  it("should be that nothing is selected, that it is locked, or that it takes one", () => {
    expect(explain(ECommand.CUT)).toBe("Nothing is selected");

    fillDocument({ id: "One" });
    useDocumentStore.getState().setLocked(["One"], true);

    expect(explain(ECommand.CUT)).toBe("What is selected is locked");
    expect(explain(ECommand.COPY)).toBeNull();

    expect(explain(ECommand.REPEAT_IN_GRID)).toBeNull();

    useDocumentStore.getState().setHidden(["One"], true);

    expect(explain(ECommand.REPEAT_IN_GRID)).toBe("What is selected is hidden");

    fillDocument({ id: "Two" });
    useDocumentStore.getState().select(["One", "Two"]);

    expect(explain(ECommand.RENAME)).toBe("A name is given to one TextDraw or one group");
  });

  it("should be that there is no TextDraw of the kind, for what goes by all of them and not by what is selected", () => {
    const ids = [ECommand.SELECT_NEXT, ECommand.SELECT_PREVIOUS, ECommand.TOGGLE_HIDDEN_GLOBAL, ECommand.TOGGLE_HIDDEN_PLAYER];
    const none = "There is no TextDraw to select";

    expect(ids.map(explain)).toEqual([none, none, "There is no global TextDraw", "There is no per-player TextDraw"]);

    fillDocument({ id: "One" });
    expect(ids.map(explain)).toEqual([null, null, null, "There is no per-player TextDraw"]);
  });

  it("should be that a guide is selected where one is in the place of the TextDraws, and that there are none to remove", () => {
    expect(explain(ECommand.REMOVE_GUIDES)).toBe("The project has no guides");

    layGuides([EAxis.X, 320]);
    useGuideStore.getState().select("x320");

    expect(explain(ECommand.CUT)).toBe("A guide is selected, and no TextDraw");
    expect(explain(ECommand.RENAME)).toBe("A guide is selected, and no TextDraw");
    expect(explain(ECommand.NUDGE_UP)).toBe("A guide is selected, and no TextDraw");
    expect(explain(ECommand.DELETE)).toBeNull();
    expect(explain(ECommand.REMOVE_GUIDES)).toBeNull();
  });

  it("should be how many it takes, and what kind", () => {
    fillDocument({ id: "One" });

    expect(explain(ECommand.DISTRIBUTE_HORIZONTALLY)).toBe("It takes three that show");
    expect(explain(ECommand.FLIP_VERTICALLY)).toBe("Only sprites, model previews and groups are mirrored");

    fillDocument({ id: "Icon", font: EFont.SPRITE });

    expect(explain(ECommand.FLIP_VERTICALLY)).toBeNull();
  });

  it("should be that there is no group, for what is done with one", () => {
    const COMMANDS_OF_GROUPS = [ECommand.GROUP, ECommand.UNGROUP, ECommand.SELECT_INSIDE, ECommand.SELECT_AROUND];

    expect(COMMANDS_OF_GROUPS.map(explain)).toEqual(COMMANDS_OF_GROUPS.map(() => "Nothing is selected"));

    fillDocument({ id: "One" });

    expect(COMMANDS_OF_GROUPS.map(explain)).toEqual([null, "No group is selected", "No group is selected", "What is selected is in no group"]);

    editNest({ Card: ["a", { Icon: ["b"] }] });
    selectUnits([toGroupUnit("Icon")]);

    expect(COMMANDS_OF_GROUPS.map(explain)).toEqual([null, null, null, null]);
    expect(explain(ECommand.EDIT_CONTENT)).toBe("One TextDraw is edited at a time, and no group");
  });

  it("should be that what is ready-made says nothing, or is locked", () => {
    editPiece(EPieceKind.BUTTON);
    expect(explain(ECommand.EDIT_CONTENT)).toBeNull();

    useDocumentStore.getState().setLocked(useDocumentStore.getState().selection, true);
    expect(explain(ECommand.EDIT_CONTENT)).toBe("What is selected is locked");

    editPiece(EPieceKind.FRAME);
    expect(explain(ECommand.EDIT_CONTENT)).toBe("It has no text of its own");
  });

  it("should be that groups go no deeper than they can", () => {
    const deep = (depth: number): TNest => depth === 0 ? "a" : { [`g${depth}`]: [deep(depth - 1)] };

    editNest(deep(MAX_GROUP_DEPTH));
    selectUnits([toGroupUnit(`g${MAX_GROUP_DEPTH}`)]);

    expect(explain(ECommand.GROUP)).toBe("Groups go 32 deep at most");
  });

  it("should be that it is hidden, for what goes by where something is seen", () => {
    fillDocument({ id: "One" });
    useDocumentStore.getState().setHidden(["One"], true);

    expect(explain(ECommand.ALIGN_LEFT)).toBe("What is selected is hidden");
  });

  it("should be how many projects are open, for what goes from one to another", () => {
    const [on] = useTabsStore.getState().tabs;

    expect(explain(ECommand.NEXT_PROJECT)).toBe("Only one project is open");

    useTabsStore.getState().arrange([on!, { ...on!, id: "other" }]);

    expect(explain(ECommand.NEXT_PROJECT)).toBeNull();
    expect(explain(ECommand.PROJECT_1)).toBe("It is on already");
    expect(explain(ECommand.PROJECT_2)).toBeNull();
    expect(explain(ECommand.PROJECT_3)).toBe("Only 2 projects are open");
    expect(explain(ECommand.MOVE_TAB_LEFT)).toBe("It is the first tab");
  });

  it("should be how the zoom is", () => {
    useViewStore.getState().zoomTo(1);

    expect(explain(ECommand.ZOOM_ACTUAL)).toBe("The zoom is at 100%");
  });
});
