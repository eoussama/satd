import type { IProjectMark } from "../core/types/project.type.ts";

import { createDocument } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_BACKGROUND } from "../core/consts/background.const.ts";
import { DEFAULT_EXPORT_SETTINGS } from "../core/consts/export.const.ts";
import { DEFAULT_HOVER_COLOR } from "../core/consts/play.const.ts";
import { EAway } from "../core/enums/away.enum.ts";
import { ESaveStatus } from "../core/enums/save-status.enum.ts";
import { EStorageFailure } from "../core/enums/storage-failure.enum.ts";
import { createProjectFile } from "../test/file.ts";
import { useProjectStore } from "./project.state.ts";



const MARK: IProjectMark = {
  document: createDocument({ name: "Speedometer" }),
  hidden: new Set(),
  locked: new Set(),
  screen: { width: 1920, height: 1080 },
  camera: { x: 0, y: 0, zoom: 1 },
  background: DEFAULT_BACKGROUND,
  hoverColor: DEFAULT_HOVER_COLOR,
  hoverNamed: null,
  customs: [],
  export: DEFAULT_EXPORT_SETTINGS,
};

const FILE = createProjectFile({ name: "speedometer.satd.json", mark: MARK });

describe("the project store", () => {
  describe("starting", () => {
    it("should start with a project of its own, which the browser keeps nothing of and which has no file", () => {
      const { id, projects, kept, status, failure, file } = useProjectStore.getState();

      expect(id).toMatch(/^[0-9a-f]{32}$/);
      expect(projects).toEqual([]);
      expect(kept).toBeNull();
      expect(status).toBe(ESaveStatus.SAVED);
      expect(failure).toBeNull();
      expect(file).toBeNull();
    });
  });

  describe("opening a project", () => {
    it("should take the project as the one being edited, with no file and nothing to compare with yet", () => {
      useProjectStore.getState().settle(MARK, FILE);
      useProjectStore.getState().open("two");

      expect(useProjectStore.getState()).toMatchObject({ id: "two", kept: null, file: null });
    });

    it("should take what the project holds once it is opened as what is kept of it, with the file it came from", () => {
      useProjectStore.getState().open("two");
      useProjectStore.getState().settle(MARK, FILE);

      expect(useProjectStore.getState().kept).toBe(MARK);
      expect(useProjectStore.getState().file).toBe(FILE);
    });
  });

  describe("the list of projects", () => {
    it("should take the list it is given", () => {
      const projects = [{ id: "a", name: "A", count: 1, updatedAt: 10 }];

      useProjectStore.getState().list(projects);

      expect(useProjectStore.getState().projects).toBe(projects);
    });

    it("should list a project that was kept where the time it was kept at puts it", () => {
      useProjectStore.getState().list([{ id: "a", name: "A", count: 1, updatedAt: 30 }, { id: "b", name: "B", count: 2, updatedAt: 10 }]);
      useProjectStore.getState().keep({ id: "c", name: "C", count: 0, updatedAt: 20 }, null);

      expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["a", "c", "b"]);
    });

    it("should list a project that was kept again as it is now, in place of how it was", () => {
      useProjectStore.getState().list([{ id: "a", name: "A", count: 1, updatedAt: 30 }, { id: "b", name: "B", count: 2, updatedAt: 10 }]);
      useProjectStore.getState().keep({ id: "b", name: "Renamed", count: 5, updatedAt: 40 }, null);

      expect(useProjectStore.getState().projects).toEqual([{ id: "b", name: "Renamed", count: 5, updatedAt: 40 }, { id: "a", name: "A", count: 1, updatedAt: 30 }]);
    });

    it("should take what the project being edited held when it was kept as what is kept of it", () => {
      useProjectStore.getState().open("a");
      useProjectStore.getState().keep({ id: "a", name: "A", count: 0, updatedAt: 10 }, MARK);

      expect(useProjectStore.getState().kept).toBe(MARK);
    });

    it("should leave what is kept of the project being edited alone when another project was kept", () => {
      useProjectStore.getState().open("a");
      useProjectStore.getState().settle(MARK, null);
      useProjectStore.getState().keep({ id: "b", name: "B", count: 0, updatedAt: 10 }, { ...MARK });

      expect(useProjectStore.getState().kept).toBe(MARK);
    });

    it("should take a project out of the list, and tell no listener when it is not listed", () => {
      useProjectStore.getState().list([{ id: "a", name: "A", count: 1, updatedAt: 30 }, { id: "b", name: "B", count: 2, updatedAt: 10 }]);
      useProjectStore.getState().forget("a");

      expect(useProjectStore.getState().projects.map(project => project.id)).toEqual(["b"]);

      const listener = vi.fn();
      const unsubscribe = useProjectStore.subscribe(listener);

      useProjectStore.getState().forget("a");
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe("how the keeping went", () => {
    it("should say that the project is being kept, and that it is kept", () => {
      useProjectStore.getState().report(ESaveStatus.SAVING);

      expect(useProjectStore.getState().status).toBe(ESaveStatus.SAVING);

      useProjectStore.getState().report(ESaveStatus.SAVED);

      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.SAVED, failure: null });
    });

    it("should say why the project could not be kept, and forget why once it is", () => {
      useProjectStore.getState().report(ESaveStatus.FAILED, EStorageFailure.FULL);

      expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.FAILED, failure: EStorageFailure.FULL });

      useProjectStore.getState().report(ESaveStatus.SAVED);

      expect(useProjectStore.getState().failure).toBeNull();
    });

    it("should tell no listener when nothing of it differs", () => {
      const listener = vi.fn();
      const unsubscribe = useProjectStore.subscribe(listener);

      useProjectStore.getState().report(ESaveStatus.SAVED);
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe("the file of the project", () => {
    it("should tie the project to a file, and to none", () => {
      useProjectStore.getState().attach(FILE);

      expect(useProjectStore.getState().file).toBe(FILE);

      useProjectStore.getState().attach(null);

      expect(useProjectStore.getState().file).toBeNull();
    });
  });

  it("should keep nothing of a project that is left to another window, until it goes on here or another is opened", () => {
    useProjectStore.getState().open("one");
    useProjectStore.getState().settle(MARK, FILE);
    useProjectStore.getState().leave(EAway.TAKEN);

    expect(useProjectStore.getState()).toMatchObject({ id: "one", away: EAway.TAKEN, kept: null, file: FILE });

    // What was being written as the other window took it over is no longer this window's to go by.
    useProjectStore.getState().keep({ id: "one", name: "Hud", count: 1, updatedAt: 1000 }, MARK);

    expect(useProjectStore.getState().kept).toBeNull();

    useProjectStore.getState().resume(MARK);

    expect(useProjectStore.getState()).toMatchObject({ away: null, kept: MARK, file: FILE });

    useProjectStore.getState().leave(EAway.ELSEWHERE);
    useProjectStore.getState().open("two");

    expect(useProjectStore.getState().away).toBeNull();
  });
});
