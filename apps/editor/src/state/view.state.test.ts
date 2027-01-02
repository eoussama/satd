import type { IRect } from "@satd/viewport";

import { screenToWorld, worldToScreen, worldToScreenRect, ZOOM_MAX, ZOOM_MIN } from "@satd/viewport";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_BACKGROUND } from "../core/consts/background.const.ts";
import { DEFAULT_HOVER_COLOR } from "../core/consts/play.const.ts";
import { DEFAULT_SCREEN, SCREEN_MAX, SCREEN_MIN } from "../core/consts/screen.const.ts";
import { DEFAULT_SETTINGS } from "../core/consts/settings.const.ts";
import { SETTINGS_STORAGE_KEY } from "../core/consts/storage-prefix.const.ts";
import { DEFAULT_VIEW_OPTIONS, FIT_PADDING, GRID_SIZE_MAX, RULER_SIZE } from "../core/consts/view.const.ts";
import { EBackground } from "../core/enums/background.enum.ts";
import { EViewOption } from "../core/enums/view-option.enum.ts";
import { fitView } from "../core/view/camera.helper.ts";
import { getScreenRect } from "../core/view/units.helper.ts";
import { useSettingsStore } from "./settings.state.ts";
import { useViewStore } from "./view.state.ts";



const STAGE: IRect = { x: 248, y: 41, width: 944, height: 834 };

/**
 * @description
 * Find where the game's screen shows on the stage, with the camera as the store has it now
 *
 * @returns The rectangle of the game's screen, in CSS pixels from the stage's corner
 */
function shownScreen(): IRect {
  const { camera, screen } = useViewStore.getState();

  return worldToScreenRect(camera, { x: 0, y: 0, width: screen.width, height: screen.height });
}

/**
 * @description
 * Read what the browser keeps of the settings
 *
 * @returns The kept settings, or null when nothing is kept
 */
function kept(): unknown {
  return JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) ?? "null");
}

describe("the view store", () => {
  afterEach(async () => {
    vi.resetModules();
    await import("@satd/language/english");
  });

  describe("starting", () => {
    it("should start with the default camera, which nobody placed, a stage that has no size, and the hand tool off", () => {
      const { camera, stage, hand, placed } = useViewStore.getState();

      expect(camera).toEqual({ x: 0, y: 0, zoom: 1 });
      expect(placed).toBe(false);
      expect(stage).toEqual({ x: 0, y: 0, width: 0, height: 0 });
      expect(hand).toBe(false);
    });

    it("should start with the default screen and view options when the browser kept nothing", () => {
      expect(useViewStore.getState().screen).toEqual(DEFAULT_SCREEN);
      expect(useViewStore.getState().options).toEqual(DEFAULT_VIEW_OPTIONS);
    });

    it("should start with the screen a new project has and the view options the browser kept", async () => {
      const view = { grid: true, rulers: false, guides: true, snapping: false, outline: false, gridSize: 16 };

      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ version: 1, editor: { screen: { width: 1024, height: 768 } }, view }));
      vi.resetModules();
      await import("@satd/language/english");

      const { useViewStore: fresh } = await import("./view.state.ts");

      expect(fresh.getState().screen).toEqual({ width: 1024, height: 768 });
      expect(fresh.getState().options).toEqual(view);
    });
  });

  describe("measuring the stage", () => {
    it("should fit the camera to the game's screen the first time the stage has a size", () => {
      useViewStore.getState().resizeStage(STAGE);

      const shown = shownScreen();

      expect(useViewStore.getState().stage).toEqual(STAGE);
      expect(shown.x).toBeCloseTo(RULER_SIZE + FIT_PADDING, 6);
      expect(shown.width).toBeCloseTo(STAGE.width - RULER_SIZE - FIT_PADDING * 2, 6);
      expect(shown.y + shown.height / 2).toBeCloseTo((STAGE.height + RULER_SIZE) / 2, 6);
    });

    it("should wait for a stage that has a size before it fits", () => {
      useViewStore.getState().resizeStage({ x: 248, y: 41, width: 0, height: 0 });

      expect(useViewStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });

      useViewStore.getState().resizeStage(STAGE);

      expect(shownScreen().x).toBeCloseTo(RULER_SIZE + FIT_PADDING, 6);
    });

    it("should leave the camera alone when the stage only gets larger or smaller", () => {
      useViewStore.getState().resizeStage(STAGE);

      const { camera } = useViewStore.getState();

      useViewStore.getState().resizeStage({ ...STAGE, width: 1192, height: 600 });

      expect(useViewStore.getState().camera).toEqual(camera);
      expect(useViewStore.getState().stage).toEqual({ ...STAGE, width: 1192, height: 600 });
    });

    it("should keep the world where it is in the window when the corner of the stage moves", () => {
      useViewStore.getState().resizeStage(STAGE);

      const { zoom } = useViewStore.getState().camera;
      const before = worldToScreen(useViewStore.getState().camera, { x: 960, y: 540 });

      // The layers panel collapses: the stage starts 248 pixels further left, and is as much wider.
      useViewStore.getState().resizeStage({ x: 0, y: 41, width: STAGE.width + 248, height: STAGE.height });

      const after = worldToScreen(useViewStore.getState().camera, { x: 960, y: 540 });

      expect(after.x).toBeCloseTo(before.x + 248, 6);
      expect(after.y).toBeCloseTo(before.y, 6);
      expect(useViewStore.getState().camera.zoom).toBe(zoom);
    });

    it("should keep the stage and the view it had when the stage is squeezed to nothing, for when its room comes back", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().zoomBy(3, { x: 300, y: 200 });

      const { camera } = useViewStore.getState();

      // The window gets too narrow to leave anything between the panels, then wide again.
      useViewStore.getState().resizeStage({ x: 248, y: 41, width: 0, height: 834 });

      expect(useViewStore.getState().stage).toEqual(STAGE);
      expect(useViewStore.getState().camera).toEqual(camera);

      useViewStore.getState().resizeStage({ ...STAGE, width: 700 });

      expect(useViewStore.getState().stage).toEqual({ ...STAGE, width: 700 });
      expect(useViewStore.getState().camera).toEqual(camera);
    });

    it("should tell no listener when the stage is where it was, as large as it was", () => {
      useViewStore.getState().resizeStage(STAGE);

      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useViewStore.getState().resizeStage({ ...STAGE });
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe("the target screen", () => {
    it("should set the screen and fit the camera to the game's screen at its new size", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().panBy({ x: 300, y: -200 });
      useViewStore.getState().setScreen({ width: 640, height: 480 });

      const shown = shownScreen();

      expect(useViewStore.getState().screen).toEqual({ width: 640, height: 480 });
      expect(shown.width / shown.height).toBeCloseTo(640 / 480, 6);
      expect(shown.x).toBeCloseTo(RULER_SIZE + FIT_PADDING, 6);
      expect(shown.width).toBeCloseTo(STAGE.width - RULER_SIZE - FIT_PADDING * 2, 6);
    });

    it("should bring the screen to a size a screen can have", () => {
      useViewStore.getState().setScreen({ width: 12, height: 1e6 });

      expect(useViewStore.getState().screen).toEqual({ width: SCREEN_MIN.width, height: SCREEN_MAX.height });
    });

    it("should leave the settings alone, since the screen is the project's and not the editor's", () => {
      useViewStore.getState().setScreen({ width: 2560, height: 1080 });

      expect(useSettingsStore.getState().settings).toBe(DEFAULT_SETTINGS);
      expect(kept()).toBeNull();
    });

    it("should leave the camera alone, and tell no listener, when the screen is the one it has", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().panBy({ x: 300, y: -200 });

      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useViewStore.getState().setScreen({ ...DEFAULT_SCREEN });
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });

    it("should set the screen before the stage is measured, and leave the fitting for then", () => {
      useViewStore.getState().setScreen({ width: 1024, height: 768 });

      expect(useViewStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });

      useViewStore.getState().resizeStage(STAGE);

      expect(shownScreen().width / shownScreen().height).toBeCloseTo(1024 / 768, 6);
    });
  });

  describe("a project that is opened", () => {
    it("should take the screen and the camera of the project", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().restore({ width: 1280, height: 720 }, { x: -40, y: 12, zoom: 2 });

      expect(useViewStore.getState().screen).toEqual({ width: 1280, height: 720 });
      expect(useViewStore.getState().camera).toEqual({ x: -40, y: 12, zoom: 2 });
    });

    it("should keep the camera of the project when the stage is measured afterward", () => {
      useViewStore.getState().restore({ width: 1280, height: 720 }, { x: -40, y: 12, zoom: 2 });
      useViewStore.getState().resizeStage(STAGE);

      expect(useViewStore.getState().camera).toEqual({ x: -40, y: 12, zoom: 2 });
      expect(useViewStore.getState().placed).toBe(true);
    });

    it("should fit the camera to the screen of a project that has no camera", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().panBy({ x: 300, y: -200 });
      useViewStore.getState().restore({ width: 640, height: 480 }, null);

      expect(shownScreen().width / shownScreen().height).toBeCloseTo(640 / 480, 6);
      expect(shownScreen().x).toBeCloseTo(RULER_SIZE + FIT_PADDING, 6);
    });

    it("should leave the fitting for when the stage is measured, for a project without a camera opened before", () => {
      useViewStore.getState().restore({ width: 1280, height: 720 }, { x: -40, y: 12, zoom: 2 });
      useViewStore.getState().restore({ width: 640, height: 480 }, null);

      expect(useViewStore.getState().placed).toBe(false);

      useViewStore.getState().resizeStage(STAGE);

      expect(shownScreen().width / shownScreen().height).toBeCloseTo(640 / 480, 6);
    });

    it("should be fitted to the next stage where it was fitted to the one that went, and stay as it is otherwise", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().restore({ width: 1280, height: 720 }, null);
      useViewStore.getState().leaveStage();

      expect(useViewStore.getState()).toMatchObject({ placed: false, stage: { width: 0, height: 0 } });

      const smaller = { ...STAGE, width: STAGE.width / 2 };
      const { options, screen } = useViewStore.getState();

      useViewStore.getState().resizeStage(smaller);

      expect(useViewStore.getState().camera).toEqual(fitView(getScreenRect(screen), smaller, options));

      useViewStore.getState().restore({ width: 1280, height: 720 }, { x: -40, y: 12, zoom: 2 });
      useViewStore.getState().leaveStage();
      useViewStore.getState().resizeStage(STAGE);

      expect(useViewStore.getState().camera).toEqual({ x: -40, y: 12, zoom: 2 });
    });

    it("should bring the screen of the project to a size a screen can have", () => {
      useViewStore.getState().restore({ width: 2, height: 1e7 }, null);

      expect(useViewStore.getState().screen).toEqual({ width: SCREEN_MIN.width, height: SCREEN_MAX.height });
    });
  });

  describe("settings that are replaced", () => {
    it("should take the view options of the settings whenever something else changes them there", () => {
      const view = { grid: true, rulers: false, guides: true, snapping: false, outline: false, gridSize: 32 };

      useSettingsStore.getState().replace({ ...DEFAULT_SETTINGS, view });

      expect(useViewStore.getState().options).toEqual(view);

      useSettingsStore.getState().reset();

      expect(useViewStore.getState().options).toEqual(DEFAULT_VIEW_OPTIONS);
    });

    it("should tell no listener when the settings change in something else than the view options", () => {
      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useSettingsStore.getState().setCanvas({ nudge: 3 });
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe("the background", () => {
    it("should start as black", () => {
      expect(useViewStore.getState().background).toBe(DEFAULT_BACKGROUND);
    });

    it("should be what it is set to", () => {
      const background = { kind: EBackground.COLOR, color: 0x736FEEFF };

      useViewStore.getState().setBackground(background);

      expect(useViewStore.getState().background).toBe(background);
    });

    it("should tell no listener of a background that shows the same and keeps the same color", () => {
      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useViewStore.getState().setBackground({ ...DEFAULT_BACKGROUND });
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });

    it("should be the one of a project that is opened, and black for a project that says none", () => {
      const background = { kind: EBackground.CHECKERBOARD, color: 0x112233FF };

      useViewStore.getState().restore({ width: 1280, height: 720 }, null, background);

      expect(useViewStore.getState().background).toBe(background);

      useViewStore.getState().restore({ width: 1280, height: 720 }, { x: 0, y: 0, zoom: 1 });

      expect(useViewStore.getState().background).toBe(DEFAULT_BACKGROUND);
    });

    it("should leave the camera and the target screen alone", () => {
      useViewStore.getState().resizeStage(STAGE);

      const { camera, screen } = useViewStore.getState();

      useViewStore.getState().setBackground({ kind: EBackground.PICTURE, color: 0x112233FF });

      expect(useViewStore.getState().camera).toBe(camera);
      expect(useViewStore.getState().screen).toBe(screen);
    });
  });

  describe("the color what a player points at takes", () => {
    it("should be the one that is set, alpha included", () => {
      expect(useViewStore.getState().hoverColor).toBe(DEFAULT_HOVER_COLOR);

      useViewStore.getState().setHoverColor(0xFF000080);

      expect(useViewStore.getState().hoverColor).toBe(0xFF000080);
    });

    it("should tell no listener of the color it is already", () => {
      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useViewStore.getState().setHoverColor(DEFAULT_HOVER_COLOR);
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });

    it("should be the one of a project that is opened, and the usual one for a project that says none", () => {
      useViewStore.getState().restore({ width: 1280, height: 720 }, null, DEFAULT_BACKGROUND, 0xFF000080);

      expect(useViewStore.getState().hoverColor).toBe(0xFF000080);

      useViewStore.getState().restore({ width: 1280, height: 720 }, { x: 0, y: 0, zoom: 1 });

      expect(useViewStore.getState().hoverColor).toBe(DEFAULT_HOVER_COLOR);
    });
  });

  describe("the view options", () => {
    it.each([EViewOption.GRID, EViewOption.RULERS, EViewOption.SNAPPING, EViewOption.OUTLINE])("should toggle %s, and back, leaving the others alone", (option) => {
      useViewStore.getState().toggleOption(option);

      expect(useViewStore.getState().options).toEqual({ ...DEFAULT_VIEW_OPTIONS, [option]: !DEFAULT_VIEW_OPTIONS[option] });

      useViewStore.getState().toggleOption(option);

      expect(useViewStore.getState().options).toEqual(DEFAULT_VIEW_OPTIONS);
    });

    it("should keep the options in the settings, which keep them in the browser", () => {
      useViewStore.getState().toggleOption(EViewOption.GRID);

      expect(useSettingsStore.getState().settings.view.grid).toBe(true);
      expect(kept()).toMatchObject({ view: { grid: true } });
    });

    it("should leave the camera alone when the rulers come and go", () => {
      useViewStore.getState().resizeStage(STAGE);

      const { camera } = useViewStore.getState();

      useViewStore.getState().toggleOption(EViewOption.RULERS);

      expect(useViewStore.getState().camera).toBe(camera);
    });

    it("should set the size of the grid, within what a grid can be, and keep it", () => {
      useViewStore.getState().setGridSize(16);

      expect(useViewStore.getState().options.gridSize).toBe(16);
      expect(useSettingsStore.getState().settings.view.gridSize).toBe(16);

      useViewStore.getState().setGridSize(1e6);

      expect(useViewStore.getState().options.gridSize).toBe(GRID_SIZE_MAX);
    });

    it("should tell no listener when the grid is already that size", () => {
      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useViewStore.getState().setGridSize(DEFAULT_VIEW_OPTIONS.gridSize);
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe("the hand tool", () => {
    it("should turn on, and off again", () => {
      useViewStore.getState().toggleHand();

      expect(useViewStore.getState().hand).toBe(true);

      useViewStore.getState().toggleHand();

      expect(useViewStore.getState().hand).toBe(false);
    });

    it("should be for the session, and keep nothing in the browser", () => {
      useViewStore.getState().toggleHand();

      expect(kept()).toBeNull();
    });
  });

  describe("panning", () => {
    it("should move what is shown by the distance, at any zoom", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().zoomTo(2);

      const before = worldToScreen(useViewStore.getState().camera, { x: 100, y: 100 });

      useViewStore.getState().panBy({ x: 30, y: -12 });

      const after = worldToScreen(useViewStore.getState().camera, { x: 100, y: 100 });

      expect(after.x).toBeCloseTo(before.x + 30, 6);
      expect(after.y).toBeCloseTo(before.y - 12, 6);
    });

    it("should tell no listener when the distance is nothing", () => {
      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useViewStore.getState().panBy({ x: 0, y: 0 });
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe("zooming", () => {
    it("should keep the world point under the anchor under it", () => {
      useViewStore.getState().resizeStage(STAGE);

      const anchor = { x: 700, y: 123 };
      const under = screenToWorld(useViewStore.getState().camera, anchor);
      const { zoom } = useViewStore.getState().camera;

      useViewStore.getState().zoomBy(1.5, anchor);

      const still = screenToWorld(useViewStore.getState().camera, anchor);

      expect(useViewStore.getState().camera.zoom).toBeCloseTo(zoom * 1.5, 10);
      expect(still.x).toBeCloseTo(under.x, 6);
      expect(still.y).toBeCloseTo(under.y, 6);
    });

    it("should stop at the limits of the zoom, and tell no listener once there", () => {
      useViewStore.getState().zoomBy(1e9, { x: 0, y: 0 });

      expect(useViewStore.getState().camera.zoom).toBe(ZOOM_MAX);

      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useViewStore.getState().zoomBy(2, { x: 10, y: 10 });
      useViewStore.getState().zoomIn();
      unsubscribe();

      expect(listener).not.toHaveBeenCalled();

      useViewStore.getState().zoomBy(1e-9, { x: 0, y: 0 });

      expect(useViewStore.getState().camera.zoom).toBe(ZOOM_MIN);
    });

    it("should set a zoom around the middle of what the rulers leave of the stage", () => {
      useViewStore.getState().resizeStage(STAGE);

      const middle = { x: (STAGE.width + RULER_SIZE) / 2, y: (STAGE.height + RULER_SIZE) / 2 };
      const under = screenToWorld(useViewStore.getState().camera, middle);

      useViewStore.getState().zoomTo(1);

      const still = screenToWorld(useViewStore.getState().camera, middle);

      expect(useViewStore.getState().camera.zoom).toBe(1);
      expect(still.x).toBeCloseTo(under.x, 6);
      expect(still.y).toBeCloseTo(under.y, 6);
    });

    it("should step in and out through the stops, around the middle of the view", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().zoomTo(1);

      const middle = { x: (STAGE.width + RULER_SIZE) / 2, y: (STAGE.height + RULER_SIZE) / 2 };
      const under = screenToWorld(useViewStore.getState().camera, middle);

      useViewStore.getState().zoomIn();

      expect(useViewStore.getState().camera.zoom).toBe(1.5);

      useViewStore.getState().zoomIn();

      expect(useViewStore.getState().camera.zoom).toBe(2);

      useViewStore.getState().zoomOut();
      useViewStore.getState().zoomOut();
      useViewStore.getState().zoomOut();

      expect(useViewStore.getState().camera.zoom).toBe(0.75);
      expect(screenToWorld(useViewStore.getState().camera, middle).x).toBeCloseTo(under.x, 6);
      expect(screenToWorld(useViewStore.getState().camera, middle).y).toBeCloseTo(under.y, 6);
    });

    it("should step around a place of the stage where one is given, and keep what is under it there", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().zoomTo(1);

      const place = { x: 100, y: 600 };
      const under = screenToWorld(useViewStore.getState().camera, place);

      for (const [step, zoom] of [["zoomIn", 1.5], ["zoomIn", 2], ["zoomOut", 1.5]] as const) {
        useViewStore.getState()[step](place);

        const { camera } = useViewStore.getState();

        expect(camera.zoom).toBe(zoom);
        expect(screenToWorld(camera, place).x).toBeCloseTo(under.x, 6);
        expect(screenToWorld(camera, place).y).toBeCloseTo(under.y, 6);
      }
    });
  });

  describe("fitting", () => {
    it("should fit the camera to a rectangle of the world, clear of the rulers", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().fit({ x: 100, y: 100, width: 50, height: 400 });

      const shown = worldToScreenRect(useViewStore.getState().camera, { x: 100, y: 100, width: 50, height: 400 });

      expect(shown.y).toBeCloseTo(RULER_SIZE + FIT_PADDING, 6);
      expect(shown.height).toBeCloseTo(STAGE.height - RULER_SIZE - FIT_PADDING * 2, 6);
      expect(shown.x + shown.width / 2).toBeCloseTo((STAGE.width + RULER_SIZE) / 2, 6);
    });

    it("should fill what the rulers leave with a rectangle where it is told to leave no room around it", () => {
      useViewStore.getState().resizeStage(STAGE);
      useViewStore.getState().fit({ x: 100, y: 100, width: 50, height: 400 }, 0);

      const shown = worldToScreenRect(useViewStore.getState().camera, { x: 100, y: 100, width: 50, height: 400 });

      expect(shown.y).toBeCloseTo(RULER_SIZE, 6);
      expect(shown.height).toBeCloseTo(STAGE.height - RULER_SIZE, 6);
    });

    it("should fit the camera to the game's screen again after it was moved", () => {
      useViewStore.getState().resizeStage(STAGE);

      const { camera } = useViewStore.getState();

      useViewStore.getState().panBy({ x: 140, y: 90 });
      useViewStore.getState().zoomIn();
      useViewStore.getState().fitScreen();

      expect(useViewStore.getState().camera).toEqual(camera);
    });

    it("should do nothing while the stage has no size", () => {
      useViewStore.getState().fitScreen();
      useViewStore.getState().fit({ x: 0, y: 0, width: 10, height: 10 });

      expect(useViewStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
    });
  });

  describe("what the browser paints with", () => {
    it("should be taken to be WebGL2 until the stage finds out otherwise", () => {
      expect(useViewStore.getState().webgl).toBe(true);

      useViewStore.getState().setWebgl(false);

      expect(useViewStore.getState().webgl).toBe(false);
    });

    it("should be taken to paint until the stage finds out that it does not", () => {
      expect(useViewStore.getState().painting).toBe(true);

      useViewStore.getState().setPainting(false);

      expect(useViewStore.getState().painting).toBe(false);
    });

    it("should tell no listener what it already knew", () => {
      const listener = vi.fn();
      const unsubscribe = useViewStore.subscribe(listener);

      useViewStore.getState().setWebgl(true);
      useViewStore.getState().setWebgl(false);
      useViewStore.getState().setWebgl(false);
      useViewStore.getState().setPainting(true);
      useViewStore.getState().setPainting(false);
      useViewStore.getState().setPainting(false);
      unsubscribe();

      expect(listener).toHaveBeenCalledTimes(2);
    });
  });
});
