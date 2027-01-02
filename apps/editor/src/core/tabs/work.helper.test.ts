import type { IBackdropPicture } from "../types/background.type.ts";
import type { ITabWork } from "../types/tab.type.ts";

import { createTextDraw, ESeverity } from "@satd/model";
import { EAxis } from "@satd/snap";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useSheetStore } from "../../state/sheet.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { createCustom } from "../../test/custom.ts";
import { layGuides } from "../../test/guides.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EBackground } from "../enums/background.enum.ts";
import { ESaveStatus } from "../enums/save-status.enum.ts";
import { getGuides } from "../guide/keep.helper.ts";
import { changeAtOnce } from "../utils/at-once.ts";
import { fitView } from "../view/camera.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";
import { keepWithTab } from "./keeper.helper.ts";
import { changeWork, findAnyWork, findWork, giveWork, readWork, takeWork } from "./work.helper.ts";



const PICTURE: IBackdropPicture = { name: "server.png", width: 1, height: 1, image: {} as CanvasImageSource };

let stop: () => void = () => {};

/**
 * @description
 * Do something to nearly everything of the project the stores hold
 */
function work(): void {
  const { change, select, setHidden, setLocked } = useDocumentStore.getState();

  useViewStore.getState().resizeStage({ x: 264, y: 40, width: 912, height: 836 });
  change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
  change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "b", name: "B" })));
  select(["b"]);
  setHidden(["a"], true);
  setLocked(["b"], true);
  useViewStore.getState().setScreen({ width: 1280, height: 720 });
  useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0x112233FF });
  useViewStore.getState().setHoverColor(0x00FF7FFF);
  useViewStore.getState().panBy({ x: 30, y: -20 });
  useCustomStore.getState().put(createCustom(-2000));
  useExportStore.getState().setPawn({ functions: true });
  useSheetStore.getState().open("a { }");
  useLayersStore.getState().track("a", "b", ["b"]);
  usePictureStore.getState().show(PICTURE);
  useProjectStore.getState().report(ESaveStatus.SAVING);
  useIssuesStore.setState({ severities: new Map([["a", ESeverity.ERROR]]) });
}

/**
 * @description
 * Empty the stores, as another project does that takes the place of the one they hold
 */
function clear(): void {
  useDocumentStore.setState(useDocumentStore.getInitialState(), true);
  useCustomStore.setState(useCustomStore.getInitialState(), true);
  useExportStore.setState(useExportStore.getInitialState(), true);
  useSheetStore.setState(useSheetStore.getInitialState(), true);
  useLayersStore.setState(useLayersStore.getInitialState(), true);
  useProjectStore.setState(useProjectStore.getInitialState(), true);
  useIssuesStore.setState(useIssuesStore.getInitialState(), true);
  usePictureStore.setState(usePictureStore.getInitialState(), true);
  useViewStore.getState().restore({ width: 1920, height: 1080 }, null);
}

/**
 * @description
 * Put what was taken back, the way going to a tab does
 *
 * @param taken - What was taken
 */
function give(taken: ITabWork): void {
  changeAtOnce(() => giveWork(taken));
}

describe("what the window has of a project", () => {
  afterEach(() => {
    stop();
  });

  it("should be put back as it was taken, down to the last reference", () => {
    work();

    const before = { document: useDocumentStore.getState(), view: useViewStore.getState(), customs: useCustomStore.getState(), exported: useExportStore.getState(), sheet: useSheetStore.getState(), layers: useLayersStore.getState(), project: useProjectStore.getState(), issues: useIssuesStore.getState() };
    const taken = takeWork();

    clear();
    give(taken);

    const { history, selection, hidden, locked } = useDocumentStore.getState();

    expect(history).toBe(before.document.history);
    expect(selection).toBe(before.document.selection);
    expect(hidden).toBe(before.document.hidden);
    expect(locked).toBe(before.document.locked);
    expect(useViewStore.getState()).toMatchObject({ camera: before.view.camera, screen: before.view.screen, background: before.view.background, hoverColor: 0x00FF7FFF });
    expect(useCustomStore.getState().customs).toBe(before.customs.customs);
    expect(useExportStore.getState().settings).toBe(before.exported.settings);
    expect(useSheetStore.getState().kept).toBe("a { }");
    expect(useLayersStore.getState()).toMatchObject({ anchor: "a", active: "b", roamed: ["b"], renaming: null });
    expect(useIssuesStore.getState().severities).toBe(before.issues.severities);
    expect(usePictureStore.getState().picture).toBe(PICTURE);
    expect(useProjectStore.getState()).toMatchObject({ status: ESaveStatus.SAVING, away: null, file: null });
  });

  it("should have where the caret of its text was, and what was typed for the text while that was on its way, and leave none of it to the other", () => {
    const caret = { source: "a { }", anchor: 3, head: 3 };

    work();
    useSheetStore.getState().leave(caret);
    useSheetStore.getState().ask("box {");

    const taken = takeWork();

    useSheetStore.getState().open(null);

    expect(useSheetStore.getState()).toMatchObject({ asked: null, caret: null });

    give(taken);

    expect(useSheetStore.getState()).toMatchObject({ asked: "box {", caret });
  });

  it("should have the guide that was selected, in the place of any TextDraw, and none in a project that has none", () => {
    work();
    layGuides([EAxis.X, 320]);
    useGuideStore.getState().select("x320");

    const taken = takeWork();

    clear();

    const other = takeWork();

    give(taken);

    expect(useGuideStore.getState().selected).toBe("x320");
    expect(getGuides(useDocumentStore.getState().history.present.state)).toHaveLength(1);
    expect(useDocumentStore.getState().selection).toEqual([]);

    give(other);

    expect(useGuideStore.getState().selected).toBeNull();
    expect(getGuides(useDocumentStore.getState().history.present.state)).toEqual([]);
  });

  it("should undo and redo as if nothing had come between, with what was selected at each step", () => {
    work();

    const taken = takeWork();

    clear();
    give(taken);
    useDocumentStore.getState().undo();

    expect(useDocumentStore.getState().history.present.state.textdraws.map(textdraw => textdraw.id)).toEqual(["a"]);

    useDocumentStore.getState().redo();

    expect(useDocumentStore.getState().selection).toEqual(["b"]);
  });

  it("should keep what shows in its place in the window, when a panel came or went meanwhile", () => {
    work();

    const { camera } = useViewStore.getState();
    const taken = takeWork();

    clear();
    useViewStore.getState().resizeStage({ x: 0, y: 73, width: 1176, height: 803 });
    give(taken);

    expect(useViewStore.getState().camera.x).toBeCloseTo(camera.x - 264 / camera.zoom);
    expect(useViewStore.getState().camera.y).toBeCloseTo(camera.y + 33 / camera.zoom);
    expect(useViewStore.getState().camera.zoom).toBe(camera.zoom);
  });

  it("should keep what shows in its place in the window when it is gone back to from the start page, which has no stage", () => {
    work();

    const { camera } = useViewStore.getState();
    const taken = takeWork();

    clear();
    useViewStore.getState().leaveStage();
    give(taken);
    useViewStore.getState().resizeStage({ x: 0, y: 73, width: 1176, height: 803 });

    expect(useViewStore.getState().camera.x).toBeCloseTo(camera.x - 264 / camera.zoom);
    expect(useViewStore.getState().camera.y).toBeCloseTo(camera.y + 33 / camera.zoom);
  });

  it("should fit a view again that was fitted, to the stage as it is by then", () => {
    useViewStore.getState().resizeStage({ x: 264, y: 40, width: 912, height: 836 });

    const taken = takeWork();
    const smaller = { x: 264, y: 73, width: 500, height: 400 };

    clear();
    useViewStore.getState().resizeStage(smaller);
    give(taken);

    const { options, screen } = useViewStore.getState();

    expect(useViewStore.getState().camera).toEqual(fitView(getScreenRect(screen), smaller, options));
  });

  it("should fit a view once the stage has room, when it was taken before there was any", () => {
    give(takeWork());

    expect(useViewStore.getState().placed).toBe(false);
  });

  it("should have what parts of the editor keep beside the stores, and hand it back to them", () => {
    let scroll = 120;

    stop = keepWithTab("scroll", { read: () => scroll, take: kept => scroll = kept ?? 0 });

    const taken = takeWork();

    scroll = 0;
    give(taken);

    expect(scroll).toBe(120);
  });

  describe("found by the project", () => {
    it("should be what the stores hold of the one that is on, and what its tab has of any other", () => {
      const taken = takeWork();
      const { id } = useProjectStore.getState();
      const tab = { id: "other", name: "Other", work: taken, isBehind: false, isAway: false, isNew: false, isPinned: false };

      useTabsStore.getState().arrange([...useTabsStore.getState().tabs, tab, { ...tab, id: "unread", work: null }]);

      expect(findWork(id)).toEqual(readWork());
      expect(findWork("other")).toBe(taken);
      expect(findWork("unread")).toBeNull();
      expect(findWork("none")).toBeNull();
    });

    it("should be changed on its tab alone", () => {
      const change = vi.fn((other: ITabWork) => ({ ...other, picture: PICTURE }));
      const tab = { id: "other", name: "Other", work: takeWork(), isBehind: false, isAway: false, isNew: false, isPinned: false };

      useTabsStore.getState().arrange([...useTabsStore.getState().tabs, tab, { ...tab, id: "unread", work: null }]);

      for (const id of [useProjectStore.getState().id, "unread", "none"]) {
        changeWork(id, change);
      }

      expect(change).not.toHaveBeenCalled();

      changeWork("other", change);

      expect(findWork("other")?.picture).toBe(PICTURE);
    });

    it("should be changed as well once its tab was closed, for when that is opened again", () => {
      useTabsStore.getState().shelve([{ id: "closed", name: "Closed", work: takeWork(), index: 0, keptAt: 0 }]);
      changeWork("closed", work => ({ ...work, picture: PICTURE }));

      expect(findAnyWork("closed")?.picture).toBe(PICTURE);
      expect(findWork("closed")).toBeNull();
    });
  });
});
