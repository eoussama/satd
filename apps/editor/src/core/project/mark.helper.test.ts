import type { IProjectMark } from "../types/project.type.ts";

import { createDocument, createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createCustom } from "../../test/custom.ts";
import { makePalette } from "../../test/palettes.ts";
import { DEFAULT_BACKGROUND } from "../consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../consts/export.const.ts";
import { DEFAULT_HOVER_COLOR } from "../consts/play.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EBackground } from "../enums/background.enum.ts";
import { isSameContent, isSameMark, readProjectMark } from "./mark.helper.ts";



const MARK: IProjectMark = {
  document: createDocument({ name: "Speedometer" }),
  hidden: new Set(["a"]),
  locked: new Set(),
  screen: { width: 1920, height: 1080 },
  camera: { x: 10, y: 20, zoom: 2 },
  background: DEFAULT_BACKGROUND,
  hoverColor: DEFAULT_HOVER_COLOR,
  hoverNamed: null,
  customs: [],
  export: DEFAULT_EXPORT_SETTINGS,
};

describe("the mark of a project", () => {
  describe("taken", () => {
    it("should be what the stores hold now: the document, what is hidden and locked, the screen and the camera", () => {
      const { history, hidden, locked } = useDocumentStore.getState();
      const { screen, camera } = useViewStore.getState();
      const mark = readProjectMark();

      expect(mark.document).toBe(history.present.state);
      expect(mark.hidden).toBe(hidden);
      expect(mark.locked).toBe(locked);
      expect(mark.screen).toBe(screen);
      expect(mark.camera).toBe(camera);
    });

    it("should be another once the document changes, and the same again once the change is undone", () => {
      const before = readProjectMark();

      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));

      expect(isSameMark(readProjectMark(), before)).toBe(false);

      useDocumentStore.getState().undo();

      expect(isSameMark(readProjectMark(), before)).toBe(true);
    });
  });

  describe("compared", () => {
    it("should be the same after a step that made another document with nothing in it other", () => {
      const before = readProjectMark();

      useDocumentStore.getState().change("Rename palette", document => ({ ...document }));

      expect(readProjectMark().document).not.toBe(before.document);
      expect(isSameContent(readProjectMark(), before)).toBe(true);

      useDocumentStore.getState().change("Rename palette", document => ({ ...document, palettes: [makePalette("shop", {})] }));

      expect(isSameContent(readProjectMark(), before)).toBe(false);
    });

    it("should be the same as itself, and as a mark of the very same things", () => {
      expect(isSameMark(MARK, MARK)).toBe(true);
      expect(isSameMark(MARK, { ...MARK, screen: { ...MARK.screen }, camera: { ...MARK.camera } })).toBe(true);
    });

    it("should differ when the document, what is hidden, what is locked, the screen, what is behind the TextDraws, the hover color or a custom model differs", () => {
      expect(isSameContent(MARK, { ...MARK, document: { ...MARK.document, name: "Hud" } })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, hidden: new Set(["b"]) })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, hidden: new Set(["a", "b"]) })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, locked: new Set(["a"]) })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, screen: { width: 1280, height: 720 } })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, background: { ...MARK.background, kind: EBackground.CHECKERBOARD } })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, background: { ...MARK.background, color: 0x010203FF } })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, hoverColor: 0x010203FF })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, hoverNamed: { palette: "shop", color: "gold" } })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, customs: [createCustom(-2000)] })).toBe(false);
    });

    it("should differ when the document is exported another way, and not for what is remembered of a TextDraw it does not have", () => {
      const read = { gone: { setters: [], arguments: {} } };
      const document = createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "gone", name: "Gone" })] });

      expect(isSameContent(MARK, { ...MARK, export: { ...MARK.export, pawn: { ...MARK.export.pawn, functions: true } } })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, export: { ...MARK.export, picture: { ...MARK.export.picture, scale: 2 } } })).toBe(false);
      expect(isSameContent(MARK, { ...MARK, export: { ...MARK.export, read } })).toBe(true);
      expect(isSameContent({ ...MARK, document }, { ...MARK, document, export: { ...MARK.export, read } })).toBe(false);
    });

    it("should hold the same when other sets have the very ids that were hidden and locked", () => {
      expect(isSameContent(MARK, { ...MARK, hidden: new Set(["a"]), locked: new Set() })).toBe(true);
    });

    it("should hold the same again once what was hidden is shown and what was locked is unlocked", () => {
      useDocumentStore.getState().open(createDocument({ name: "Speedometer", textdraws: [createTextDraw({ id: "a", name: "A" })] }));

      const before = readProjectMark();

      useDocumentStore.getState().setHidden(["a"], true);
      useDocumentStore.getState().setLocked(["a"], true);

      expect(isSameContent(readProjectMark(), before)).toBe(false);

      useDocumentStore.getState().setHidden(["a"], false);
      useDocumentStore.getState().setLocked(["a"], false);

      expect(isSameContent(readProjectMark(), before)).toBe(true);
    });

    it("should hold the same apart from the camera when only the camera differs, and not be the same mark", () => {
      const panned = { ...MARK, camera: { x: 11, y: 20, zoom: 2 } };

      expect(isSameContent(MARK, panned)).toBe(true);
      expect(isSameMark(MARK, panned)).toBe(false);
    });
  });
});
