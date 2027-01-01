import { createTextDraw, EFont, EPieceKind } from "@satd/model";
import { EAxis } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { nest } from "../../test/groups.ts";
import { layGuides } from "../../test/guides.ts";
import { editPiece, putPiece } from "../../test/pieces.ts";
import { TYPING_PART } from "../consts/part.const.ts";
import { PIECE_TITLES } from "../consts/piece.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { isHalfShown, toggleHalf } from "../panel/half.helper.ts";
import { editContentCommand } from "./edit-content.command.ts";



/**
 * @description
 * Put a stage on the page to type on, with what shows what is typed there already
 *
 * @returns The stage
 */
async function layCanvas(): Promise<HTMLElement> {
  const canvas = document.body.appendChild(document.createElement("main"));

  canvas.dataset.slot = "canvas";
  canvas.tabIndex = 0;
  await TYPING_PART.load();

  return canvas;
}

describe("the edit content command", () => {
  beforeEach(() => {
    const textdraws = [
      createTextDraw({ id: "text", name: "text", text: "Text" }),
      createTextDraw({ id: "titled", name: "titled", text: "Text", useBox: true }),
      createTextDraw({ id: "box", name: "box", text: "_", useBox: true }),
      createTextDraw({ id: "sprite", name: "sprite", font: EFont.SPRITE }),
      createTextDraw({ id: "preview", name: "preview", font: EFont.PREVIEW }),
    ];

    for (const textdraw of textdraws) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, textdraw));
    }
  });

  it("should be available while one TextDraw is selected, and not for none or several", () => {
    const available = [[], ["text"], ["text", "box"], ["sprite"]].map((ids) => {
      useDocumentStore.getState().select(ids);

      return editContentCommand.isAvailable();
    });

    expect(available).toEqual([false, true, false, true]);
  });

  it("should ask for what makes the TextDraw what it is", () => {
    const asked = ["box", "sprite", "preview"].map((id) => {
      useDocumentStore.getState().select([id]);
      editContentCommand.run();

      return usePropertiesStore.getState().asked;
    });

    expect(asked).toEqual([EAsk.BOX_COLOR, EAsk.SPRITE, EAsk.MODEL]);
  });

  it("should have a text typed right on the canvas, and open no panel for it", async () => {
    const canvas = await layCanvas();

    toggleHalf(EHalf.PROPERTIES);

    for (const id of ["text", "titled"]) {
      useDocumentStore.getState().select([id]);
      editContentCommand.run();

      expect(useTypingStore.getState().typed?.id).toBe(id);
    }

    expect(usePropertiesStore.getState().asked).toBeNull();
    expect(isHalfShown(EHalf.PROPERTIES)).toBe(false);
    (document.activeElement as HTMLElement).blur();
    canvas.remove();
  });

  it("should ask for the text in the properties where nothing of it is on the canvas to type into", () => {
    useDocumentStore.getState().setHidden(["text"], true);
    useDocumentStore.getState().select(["text"]);
    editContentCommand.run();

    expect(usePropertiesStore.getState().asked).toBe(EAsk.TEXT);
    expect(useTypingStore.getState().typed).toBeNull();
  });

  it("should ask for the number of the guide that is selected", () => {
    layGuides([EAxis.X, 320]);
    useDocumentStore.getState().select([]);
    useGuideStore.getState().select("x320");

    expect(editContentCommand.isAvailable()).toBe(true);

    editContentCommand.run();

    expect(usePropertiesStore.getState().asked).toBe(EAsk.GUIDE);
  });

  it("should put one in the middle first while a tool is taken up that draws, and ask for what makes that one what it is", () => {
    useDocumentStore.getState().select([]);
    useToolStore.getState().take(ETextDrawKind.SPRITE);

    expect(editContentCommand.isAvailable()).toBe(true);

    editContentCommand.run();

    const { history, selection } = useDocumentStore.getState();
    const added = history.present.state.textdraws.at(-1);

    expect(history.present.state.textdraws).toHaveLength(6);
    expect(added).toMatchObject({ font: EFont.SPRITE, position: { x: 288, y: 192 } });
    expect(selection).toEqual([added?.id]);
    expect(usePropertiesStore.getState().asked).toBe(EAsk.SPRITE);
    expect(useToolStore.getState().tool).toBeNull();
  });

  it("should have the text of what is ready-made typed on the canvas once that was put in the middle, where it has one of its own, with all of it selected as one", async () => {
    const canvas = await layCanvas();

    for (const [piece, typed] of [["button", "button_label"], ["frame", undefined], ["radial", undefined], ["window", "window_title"]] as const) {
      useToolStore.getState().pick({ piece });
      useToolStore.getState().take(EToolKind.PREFAB);
      editContentCommand.run();

      expect([useToolStore.getState().tool, useTypingStore.getState().typed?.id, useDocumentStore.getState().selectedGroups]).toEqual([null, typed, [PIECE_TITLES[piece]]]);
      canvas.focus();
    }

    expect(usePropertiesStore.getState().asked).toBeNull();
    canvas.remove();
  });

  it("should have the text of what is ready-made and selected as one typed on the canvas, and what a ring says of how full it is as well", async () => {
    const canvas = await layCanvas();

    for (const [kind, typed] of [[EPieceKind.BUTTON, "button_label"], [EPieceKind.RADIAL, "radial_label"]] as const) {
      editPiece(kind);
      expect(editContentCommand.isAvailable()).toBe(true);
      editContentCommand.run();

      expect([useTypingStore.getState().typed?.id, useDocumentStore.getState().selectedGroups]).toEqual([typed, [kind]]);
      expect(document.activeElement?.getAttribute("aria-label")).toBe(`Text of ${kind}`);
      canvas.focus();
    }

    expect(usePropertiesStore.getState().asked).toBeNull();
    canvas.remove();
  });

  it("should ask for the text of what is ready-made in the properties where nothing of it is on the canvas to type into", () => {
    for (const keep of [() => useDocumentStore.getState().setHidden(["button_label"], true), () => useDocumentStore.getState().setLocked(["button_label"], true)]) {
      editPiece(EPieceKind.BUTTON);
      usePropertiesStore.getState().answer();
      keep();
      editContentCommand.run();

      expect(usePropertiesStore.getState().asked).toBe(EAsk.TEXT);
      expect(useTypingStore.getState().typed).toBeNull();
    }
  });

  it("should be there for nothing ready-made that says nothing, for a number nobody sees, for what is locked and for several", () => {
    editPiece(EPieceKind.FRAME);
    expect(editContentCommand.isAvailable()).toBe(false);

    editPiece(EPieceKind.RADIAL);
    useDocumentStore.getState().setHidden(["radial_label"], true);
    expect(editContentCommand.isAvailable()).toBe(false);

    editPiece(EPieceKind.BUTTON);
    useDocumentStore.getState().setLocked(useDocumentStore.getState().selection, true);
    expect(editContentCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().open(putPiece(putPiece(nest(), EPieceKind.BUTTON), EPieceKind.WINDOW));
    useDocumentStore.getState().select([], ["button", "window"]);
    expect(editContentCommand.isAvailable()).toBe(false);
  });

  it("should put nothing there with a tool that draws nothing, and ask for what is selected as without one", () => {
    useDocumentStore.getState().select([]);
    useToolStore.getState().take(EStageTool.ZOOM);

    expect(editContentCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["sprite"]);
    editContentCommand.run();

    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(5);
    expect(usePropertiesStore.getState().asked).toBe(EAsk.SPRITE);
    expect(useToolStore.getState().tool).toBe(EStageTool.ZOOM);
  });

  it("should open the properties for it", () => {
    toggleHalf(EHalf.PROPERTIES);
    useDocumentStore.getState().select(["sprite"]);
    editContentCommand.run();

    expect(isHalfShown(EHalf.PROPERTIES)).toBe(true);

    editContentCommand.run();

    expect(isHalfShown(EHalf.PROPERTIES)).toBe(true);
  });
});
