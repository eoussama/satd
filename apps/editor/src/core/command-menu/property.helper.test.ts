import type { IMenuItem, IMenuNumbers, IMenuPage, TMenuControl } from "../types/menu.type.ts";

import { invariant } from "@eoussama/core";
import { EAlignment, EFont, EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { countSteps, fillDocument, findRow, readTextDraw, toRows } from "../../test/menu.ts";
import { EProperty } from "../enums/property.enum.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { readTypedValue, toControlItem, toControlPage } from "./control.helper.ts";
import { toPropertyControls } from "./property.helper.ts";



/**
 * @description
 * Find what sets a property
 *
 * @param id - What tells the control from the others, without what they all start with
 * @returns The control
 */
function control(id: string): TMenuControl {
  const found = Object.values(toPropertyControls()).flat().find(other => other.id === `property:${id}`);

  invariant(found, `No control sets ${id}`);

  return found;
}

/**
 * @description
 * Open the level of a property
 *
 * @param id - What tells the control from the others
 * @returns The level
 */
function open(id: string): IMenuPage {
  const found = control(id);

  invariant(found.kind !== "switch", `${id} has no level`);

  return toControlPage(found);
}

/**
 * @description
 * Set a property to what is typed after its name
 *
 * @param id - What tells the control from the others
 * @param text - What is typed
 * @returns The row that set it
 */
function set(id: string, text: string): IMenuItem {
  const [item] = readTypedValue(control(id), text);

  invariant(item, `${text} is no value of ${id}`);
  item.run?.();

  return item;
}

describe("the properties in the command menu", () => {
  describe("with nothing selected", () => {
    it("should say so, each of them", () => {
      for (const found of Object.values(toPropertyControls()).flat()) {
        expect(toControlItem(found).problem, found.title).toBe("Nothing is selected");
      }
    });
  });

  describe("of one TextDraw", () => {
    beforeEach(() => fillDocument({ id: "Speedo", text: "120", position: { x: 10, y: 20 }, letterSize: { x: 0.25, y: 1 } }));

    it("should say what each is", () => {
      expect(toControlItem(control("position")).value).toBe("10, 20");
      expect(toControlItem(control("letter-size")).value).toBe("0.25, 1");
      expect(toControlItem(control("font")).value).toBe("1 · Aharoni Bold");
      expect(toControlItem(control("text")).value).toBe("120");
      expect(toControlItem(control("selectable")).active).toBe(false);
    });

    it("should set numbers as the properties do, one or several as one step, as the game holds them", () => {
      const steps = countSteps();

      set("position", "320 240");

      expect(readTextDraw().position).toEqual({ x: 320, y: 240 });
      expect(countSteps()).toBe(steps + 1);

      set("position-x", "12.5");
      set("letter-size", "0.3 1.5");

      expect(readTextDraw().position).toEqual({ x: 12.5, y: 240 });
      expect(readTextDraw().letterSize).toEqual({ x: Math.fround(0.3), y: 1.5 });
    });

    it("should keep a number within what the game holds, and say the one it sets", () => {
      expect(set("outline", "500").title).toBe("Outline: 127");
      expect(readTextDraw().outline).toBe(127);
    });

    it("should set a font by its number and by its name", () => {
      set("font", "pricedown");

      expect(readTextDraw().font).toBe(EFont.PRICEDOWN);

      set("font", "0");

      expect(readTextDraw().font).toBe(EFont.GOTHIC);
    });

    it("should set colors, the scope, the alignment, the text and what is on or off", () => {
      set("color", "#F2C14E");
      set("background-color", "red");
      set("scope", "per-player");
      set("alignment", "center");
      set("text", "Hello  ~r~World");
      set("selectable", "on");

      expect(readTextDraw()).toMatchObject({ color: 0xF2C14EFF, backgroundColor: 0xFF0000FF, scope: EScope.PLAYER, alignment: EAlignment.CENTER, text: "Hello  ~r~World", selectable: true });
    });

    it("should give it a name, and say why it cannot take one", () => {
      expect(toRows(open("name").list("1 2"))[0]?.problem).toContain("A name has letters");

      set("name", "Tacho");

      expect(readTextDraw().name).toBe("Tacho");
      expect(useDocumentStore.getState().selection).toHaveLength(1);
    });

    it("should be no step when it is set to what it is", () => {
      const steps = countSteps();

      set("position", "10 20");

      expect(countSteps()).toBe(steps);
    });

    it("should show a value while it is gone through, and be as it was after that", () => {
      const page = open("font");
      const { history } = useDocumentStore.getState();
      const putBack = page.trial?.();

      findRow(toRows(page.list("")), "property:font=3").show?.();

      expect(readTextDraw().font).toBe(EFont.PRICEDOWN);
      expect(page.chosen?.()).toBe("property:font=1");

      putBack?.();

      expect(useDocumentStore.getState().history).toBe(history);
    });

    it("should say why the game does not read one, unless the settings have that shown", () => {
      expect(toControlItem(control("box-color")).problem).toBe("The box is off");
      expect(toControlItem(control("model")).problem).toBe("Only a model preview reads it");
      expect(toControlItem(control("texture")).problem).toBe("Only a sprite has a texture");

      useSettingsStore.getState().setEditor({ showIgnored: true });

      expect(toControlItem(control("box-color")).problem).toBeNull();
      expect(toControlItem(control("model")).problem).toBeNull();

      set("box-color", "blue");

      expect(readTextDraw().boxColor).toBe(0x0000FFFF);
    });

    it("should call the two values of the text size what they mean for it", () => {
      expect([control("text-size-x").title, control("text-size-y").title]).toEqual(["Right edge", "Click height"]);

      set("alignment", "center");

      expect([control("text-size-x").title, control("text-size-y").title]).toEqual(["Click height", "Width"]);
    });
  });

  describe("of several", () => {
    beforeEach(() => fillDocument({ id: "One", position: { x: 1, y: 5 }, color: 0xFF }, { id: "Two", position: { x: 2, y: 5 }, color: 0xFFFF }));

    it("should say which differ", () => {
      expect(toControlItem(control("position")).value).toBe("Mixed, 5");
      expect(toControlItem(control("color")).value).toBe("Mixed");
      expect(toControlItem(control("name")).problem).toBe("A name is given to one TextDraw or one group");
    });

    it("should be set for all of them, as one step", () => {
      const steps = countSteps();

      set("position-x", "300");

      expect([readTextDraw("One").position.x, readTextDraw("Two").position.x]).toEqual([300, 300]);
      expect(countSteps()).toBe(steps + 1);
    });
  });

  describe("of a group", () => {
    // From 100 to 250 across and from 100 to 150 down.
    beforeEach(() => {
      editNest("a", { Card: ["b", "c"] });
      selectUnits([toGroupUnit("Card")]);
    });

    it("should be its name, which can be any text", () => {
      expect(toControlItem(control("name")).value).toBe("Card");

      set("name", "Price & buttons");

      expect(toNest()).toEqual(["a", { "Price & buttons": ["b", "c"] }]);
    });

    it("should be where its frame is and how large, by which all of it is moved and scaled", () => {
      expect(toControlItem(control("position")).value).toBe("100, 100");
      expect(toControlItem(control("frame-size")).value).toBe("150, 50");

      set("position", "0 10");
      set("frame-size", "300 50");

      expect([readTextDraw("b"), readTextDraw("c")].map(({ position, textSize }) => [position.x, position.y, textSize.x, textSize.y])).toEqual([[0, 10, 100, 50], [200, 10, 100, 50]]);
      expect(countSteps()).toBe(2);
    });

    it("should show on the canvas while it is typed, from where it was, and leave it so when it is given up", () => {
      const { show, trial } = control("position-x") as IMenuNumbers;
      const stop = trial?.();

      show?.([40]);
      show?.([50]);

      expect([readTextDraw("b").position.x, readTextDraw("c").position.x]).toEqual([50, 150]);

      stop?.();

      expect(readTextDraw("b").position.x).toBe(100);
      expect(countSteps()).toBe(0);
    });

    it("should have a size of its own only while a group is selected", () => {
      selectUnits([toTextDrawUnit("a")]);

      expect(toControlItem(control("frame-size")).problem).toBe("No group is selected");
      expect(toControlItem(control("position")).value).toBe("0, 100");
    });
  });

  describe("of a sprite", () => {
    beforeEach(() => fillDocument({ id: "Icon", font: EFont.SPRITE, text: "hud:arrow" }));

    it("should pick its texture among those that are known, or take one that is typed", () => {
      const page = open("texture");

      findRow(toRows(page.list("radar_race")), "property:texture=hud:radar_race").run?.();

      expect(readTextDraw().text).toBe("hud:radar_race");

      toRows(page.list("my_txd:logo"))[0]?.run?.();

      expect(readTextDraw().text).toBe("my_txd:logo");
      expect(toControlItem(control("letter-size")).problem).toBe("A sprite does not read the letter size");
    });
  });

  describe("of a model preview", () => {
    beforeEach(() => fillDocument({ id: "Car", font: EFont.PREVIEW, preview: { model: 411 } }));

    it("should pick its model by name and by number", () => {
      expect(toControlItem(control("model")).value).toBe("Infernus (411)");

      set("model", "cheetah");

      expect(readTextDraw().preview.model).toBe(415);

      set("model", "560");

      expect(readTextDraw().preview.model).toBe(560);
      set("model", "99999");

      expect(readTextDraw().preview.model).toBe(32767);
    });

    it("should turn it, to angles and to a ready view, and paint it", () => {
      set("rotation", "-15 0 -35");

      expect(readTextDraw().preview.rotation).toEqual({ x: -15, y: 0, z: -35 });
      expect(open("ready-view").chosen?.()).toBe("property:ready-view=quarter");

      set("ready-view", "back");

      expect(readTextDraw().preview.rotation).toEqual({ x: 0, y: 0, z: 180 });

      set("vehicle-color-1", "3");

      expect(readTextDraw().preview.vehicleColors[0]).toBe(3);
      expect(toControlItem(control("vehicle-color-1")).value).toBe("3");
    });

    it("should take any number of a color that the game holds, also one no palette lists, and none for -1", () => {
      set("vehicle-color-1", "300");
      set("vehicle-color-2", "99999");

      expect(readTextDraw().preview.vehicleColors).toEqual([300, 32767]);
      expect(set("vehicle-color-1", "-1").title).toBe("Vehicle color 1: None");
      expect(readTextDraw().preview.vehicleColors).toEqual([-1, 32767]);
      expect(toRows(open("vehicle-color-1").list("none"))[0]?.id).toBe("property:vehicle-color-1=-1");
    });
  });

  it("should have something for every property", () => {
    expect(Object.keys(toPropertyControls()).sort()).toEqual(Object.values(EProperty).sort());
    expect(Object.values(toPropertyControls()).every(controls => controls.length > 0)).toBe(true);
  });

  describe("of a picture and its texts together", () => {
    beforeEach(() => fillDocument({ id: "car", font: EFont.PREVIEW, preview: { model: 411 } }, { id: "icon", font: EFont.SPRITE, text: "hud:radardisc" }, { id: "name", text: "Infernus" }));

    it("should be what those have that the game reads it for, and be set on them alone", () => {
      useDocumentStore.getState().select(["car", "icon", "name"]);

      expect(toControlItem(control("model")).value).toMatch(/411/);
      expect(toControlItem(control("texture"))).toMatchObject({ value: "hud:radardisc", problem: null });
      expect(toControlItem(control("text")).value).toBe("Infernus");

      set("model", "415");
      set("texture", "hud:radar_race");
      set("text", "Cheetah");

      expect(["car", "icon", "name"].map(id => readTextDraw(id).preview.model)).toEqual([415, 0, 0]);
      expect(["icon", "name"].map(id => readTextDraw(id).text)).toEqual(["hud:radar_race", "Cheetah"]);
    });
  });
});
