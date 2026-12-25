import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { readProjectMark } from "./mark.helper.ts";
import { isFileBehind, isProjectKept, snapshotProject } from "./snapshot.helper.ts";



/**
 * @description
 * Add a TextDraw to the store's document, as one step
 *
 * @param id - The id of the TextDraw
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

describe("the project as it is now", () => {
  describe("its snapshot", () => {
    it("should hold the document, and beside it what is hidden and locked, the screen, the camera and the background", () => {
      add("a");
      add("b");
      useDocumentStore.getState().setHidden(["b"], true);
      useDocumentStore.getState().setLocked(["a"], true);
      useViewStore.getState().setScreen({ width: 1280, height: 720 });
      useViewStore.getState().panBy({ x: -30, y: 12 });

      const project = snapshotProject();

      expect(project.document).toBe(useDocumentStore.getState().history.present.state);
      expect(project.editor).toEqual({ hidden: ["b"], locked: ["a"], screen: { width: 1280, height: 720 }, camera: useViewStore.getState().camera, background: useViewStore.getState().background, customs: [], export: null });
    });

    it("should hold how the project is exported once something was asked for", () => {
      useExportStore.getState().setPawn({ functions: true });

      expect(snapshotProject().editor.export?.pawn.functions).toBe(true);
    });

    it("should leave out what is hidden or locked and is no longer in the document", () => {
      add("a");
      useDocumentStore.getState().setHidden(["a"], true);
      useDocumentStore.getState().undo();

      expect(snapshotProject().editor.hidden).toEqual([]);
    });
  });

  describe("whether the browser keeps it", () => {
    it("should not be kept until it is among the projects the browser keeps", () => {
      expect(isProjectKept()).toBe(false);

      useProjectStore.getState().keep({ id: useProjectStore.getState().id, name: "Untitled", count: 0, updatedAt: 1 }, null);

      expect(isProjectKept()).toBe(true);
    });

    it("should not be kept because another project is", () => {
      useProjectStore.getState().keep({ id: "another", name: "Untitled", count: 0, updatedAt: 1 }, null);

      expect(isProjectKept()).toBe(false);
    });
  });

  describe("whether its file is behind", () => {
    it("should have no file to be behind until it is tied to one", () => {
      add("a");

      expect(isFileBehind()).toBe(false);
    });

    it("should be behind once the project changes, and no longer once the change is undone", () => {
      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });

      expect(isFileBehind()).toBe(false);

      add("a");

      expect(isFileBehind()).toBe(true);

      useDocumentStore.getState().undo();

      expect(isFileBehind()).toBe(false);
    });

    it("should be behind once the screen or what is hidden changes", () => {
      add("a");
      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
      useViewStore.getState().setScreen({ width: 1280, height: 720 });

      expect(isFileBehind()).toBe(true);

      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
      useDocumentStore.getState().setHidden(["a"], true);

      expect(isFileBehind()).toBe(true);
    });

    it("should not be behind because the project was panned across", () => {
      useProjectStore.getState().attach({ name: "hud.satd.json", handle: null, mark: readProjectMark() });
      useViewStore.getState().panBy({ x: 40, y: 0 });

      expect(isFileBehind()).toBe(false);
    });
  });
});
