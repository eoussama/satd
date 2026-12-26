import { invariant } from "@eoussama/core";
import { beforeEach, describe, expect, it } from "vitest";

import { usePictureStore } from "../../state/picture.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { findRow, toRows } from "../../test/menu.ts";
import { BACKGROUND_OPTIONS } from "../consts/background.const.ts";
import { SCENES } from "../consts/scene.const.ts";
import { EBackground } from "../enums/background.enum.ts";
import { readTypedValue, toControlItem, toControlPage } from "./control.helper.ts";
import { beginViewTrial } from "./trial.helper.ts";
import { LOOK_CONTROLS, toPictureItem } from "./view.helper.ts";



/**
 * @description
 * Find what sets something of the view
 *
 * @param id - What tells the control from the others, without what they all start with
 * @returns The control
 */
function control(id: string): Exclude<(typeof LOOK_CONTROLS)[number], { readonly kind: "switch" }> {
  const found = LOOK_CONTROLS.find(other => other.id === `view:${id}`);

  invariant(found !== undefined && found.kind !== "switch", `No control sets ${id}`);

  return found;
}

describe("the view in the command menu", () => {
  beforeEach(() => useViewStore.getState().resizeStage({ x: 0, y: 0, width: 1000, height: 700 }));

  it("should lay the screen out at a resolution that is typed, or at one that is offered", () => {
    readTypedValue(control("screen"), "1366x768")[0]?.run?.();

    expect(useViewStore.getState().screen).toEqual({ width: 1366, height: 768 });

    const page = toControlPage(control("screen"));

    expect(page.chosen?.()).toBe("view:screen=1366 768");
    expect(findRow(toRows(page.list("")), "view:screen=800 600")).toMatchObject({ title: "800 × 600", value: "4:3" });

    findRow(toRows(page.list("")), "view:screen=800 600").run?.();

    expect(toControlItem(control("screen")).value).toBe("800 × 600");
    expect(useSettingsStore.getState().settings.editor.screen).toEqual({ width: 1920, height: 1080 });
  });

  it("should keep a resolution within what a screen can be", () => {
    expect(readTypedValue(control("screen"), "9999 1")[0]?.title).toBe("Resolution: 7680 × 200");
  });

  it("should zoom to a percentage", () => {
    readTypedValue(control("zoom"), "150%")[0]?.run?.();

    expect(useViewStore.getState().camera.zoom).toBe(1.5);
    expect(toControlItem(control("zoom")).value).toBe("150%");
    expect(toControlPage(control("zoom")).chosen?.()).toBe("view:zoom=150");
  });

  it("should offer every kind of background, with its color and its picture in the same place", () => {
    const rows = toRows(toControlPage(control("background")).list(""));

    expect(rows.slice(0, BACKGROUND_OPTIONS.length).map(row => row.title)).toEqual(BACKGROUND_OPTIONS.map(option => option.label));
    expect(rows.slice(BACKGROUND_OPTIONS.length).map(row => row.id)).toEqual([...SCENES.map(scene => `view:background=scene:${scene.name}`), "view:background-color", "view:background-picture"]);

    findRow(rows, "view:background=checkerboard").run?.();

    expect(useViewStore.getState().background.kind).toBe(EBackground.CHECKERBOARD);
  });

  it("should fill the screen with a color, solid whatever alpha it is typed with", () => {
    readTypedValue(control("background-color"), "0x11223344")[0]?.run?.();

    expect(useViewStore.getState().background).toEqual({ kind: EBackground.COLOR, color: 0x112233FF });
  });

  it("should tell what is set from what only shows", () => {
    const page = toControlPage(control("background"));
    const putBack = beginViewTrial();

    findRow(toRows(page.list("")), "view:background=color").show?.();

    expect(useViewStore.getState().background.kind).toBe(EBackground.COLOR);
    expect(page.chosen?.()).toBe("view:background=black");

    putBack();

    expect(useViewStore.getState().background.kind).toBe(EBackground.BLACK);
  });

  it("should say which picture lies behind the TextDraws", () => {
    expect(toPictureItem().value).toBeUndefined();

    usePictureStore.getState().show({ name: "server.png", width: 1, height: 1, image: {} as ImageBitmap });

    expect(toPictureItem().value).toBe("server.png");
  });
});
