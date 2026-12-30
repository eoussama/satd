import type { IVector3 } from "@satd/model";

import type { IWheelTurn } from "../types/wheel.type.ts";

import { createTextDraw, EFont, toFloat32 } from "@satd/model";
import { EAxis, multiplyMatrices, toRotationMatrix, transformVector } from "@satd/preview";
import { describe, expect, it } from "vitest";

import { turnInFirefox } from "../../test/wheel.ts";
import { EModelView } from "../enums/model-view.enum.ts";
import { countZoomSteps, isView, stepZoom, toTurnEdit, toViewEdit, toZoomEdit, turnRotation, wrapAngle } from "./turn.helper.ts";



const NONE = { across: 0, down: 0, roll: 0 };
const CAR = createTextDraw({ id: "car", name: "Car", font: EFont.PREVIEW, preview: { model: 411 } });

/**
 * @description
 * Turn a direction of a model the way the game does, about z, then about y, then about x, and tell where it points to in the picture
 *
 * @param rotation - How the model is turned
 * @param direction - The direction, in the space of the model
 * @returns How far it points to the right, up, and toward the viewer
 */
function look(rotation: IVector3, direction: IVector3): readonly [right: number, up: number, near: number] {
  const matrix = multiplyMatrices(multiplyMatrices(toRotationMatrix(EAxis.Z, rotation.z), toRotationMatrix(EAxis.Y, rotation.y)), toRotationMatrix(EAxis.X, rotation.x));
  const { x, y, z } = transformVector(direction, matrix);

  // The camera looks toward -y with z up, and has +x on its left.
  return [-x, z, y];
}

const FRONT = { x: 0, y: 1, z: 0 };
const TOP = { x: 0, y: 0, z: 1 };

describe("turning a model preview by hand", () => {
  it("should bring an angle to the one between -180 and 180 that turns the same way", () => {
    expect([0, 180, -180, 181, -190, 360, 720 + 45, -45.5].map(wrapAngle)).toEqual([0, 180, 180, -179, 170, 0, 45, -45.5]);
  });

  it("should take the front of the model where the hand goes", () => {
    const start = { x: 0, y: 0, z: 0 };

    expect(look(turnRotation(start, { ...NONE, across: 30 }), FRONT)[0]).toBeGreaterThan(0.4);
    expect(look(turnRotation(start, { ...NONE, across: -30 }), FRONT)[0]).toBeLessThan(-0.4);
    expect(look(turnRotation(start, { ...NONE, down: 30 }), FRONT)[1]).toBeLessThan(-0.4);
    expect(look(turnRotation(start, { ...NONE, down: 30 }), TOP)[2]).toBeGreaterThan(0.4);
    expect(look(turnRotation(start, { ...NONE, roll: 30 }), TOP)[0]).toBeGreaterThan(0.4);
  });

  it("should spin a model that leans about its own upright axis, which stays where it is in the picture", () => {
    const start = { x: -20, y: 0, z: 10 };
    const before = look(start, TOP);

    look(turnRotation(start, { ...NONE, across: 77 }), TOP).forEach((value, index) => expect(value).toBeCloseTo(before[index]!, 6));
  });

  it("should leave the angles nothing turns as they are, and hold the others as the game does", () => {
    const start = { x: toFloat32(0.1), y: 400, z: toFloat32(12.3) };

    expect(turnRotation(start, { ...NONE, across: 5 })).toEqual({ x: start.x, y: 400, z: toFloat32(17.3) });
  });

  it("should turn model previews alone, and be no change when nothing is turned", () => {
    const text = createTextDraw({ id: "a", name: "A" });

    expect(toTurnEdit({ ...NONE, across: 10 })(CAR).preview.rotation).toEqual({ x: 0, y: 0, z: 10 });
    expect(toTurnEdit({ ...NONE, across: 10 })(text)).toBe(text);
    expect(toTurnEdit(NONE)(CAR)).toBe(CAR);
  });

  it("should turn a preview to a ready view, which shows the side it is named after", () => {
    const side = toViewEdit(EModelView.SIDE)(CAR);
    const back = toViewEdit(EModelView.BACK)(CAR);
    const quarter = toViewEdit(EModelView.QUARTER)(CAR);

    expect(Math.abs(look(side.preview.rotation, FRONT)[0])).toBeCloseTo(1, 6);
    expect(look(back.preview.rotation, FRONT)[2]).toBeCloseTo(-1, 6);
    expect(look(quarter.preview.rotation, FRONT)[2]).toBeGreaterThan(0.5);
    expect(look(quarter.preview.rotation, TOP)[2]).toBeGreaterThan(0.1);
    expect(isView(side.preview.rotation, EModelView.SIDE)).toBe(true);
    expect(isView({ x: 0, y: 360, z: -180 }, EModelView.BACK)).toBe(true);
    expect(isView(side.preview.rotation, EModelView.FRONT)).toBe(false);
    expect(toViewEdit(EModelView.FRONT)(CAR)).toBe(CAR);
  });

  it("should move the camera by steps that undo each other, and stop where nothing more is to be seen", () => {
    expect(stepZoom(1, 1)).toBe(toFloat32(1.1));
    expect(stepZoom(stepZoom(1, 1), -1)).toBe(1);
    expect(stepZoom(0.1, -1)).toBe(toFloat32(0.1));
    expect(stepZoom(500, -1)).toBe(20);
    expect(toZoomEdit(1)(CAR).preview.zoom).toBe(toFloat32(1.1));
    expect(toZoomEdit(0)(CAR)).toBe(CAR);
  });

  it("should count a step of the camera for a notch of the wheel, however many turns it is told in", () => {
    const wheel = (deltaY: number, more: Partial<IWheelTurn> = {}): IWheelTurn => ({ deltaX: 0, deltaY, deltaMode: 0, ctrlKey: false, metaKey: false, shiftKey: false, ...more });
    const scroll = (count: number, turn: IWheelTurn): number => {
      let rest = 0;
      let total = 0;

      for (let index = 0; index < count; index++) {
        const [steps, left] = countZoomSteps(rest, turn);

        rest = left;
        total += steps;
      }

      return total;
    };

    expect(countZoomSteps(0, wheel(100))).toEqual([1, 0]);
    expect(countZoomSteps(0, wheel(-3, { deltaMode: 1 }))).toEqual([-1, 0]);
    expect(countZoomSteps(0, wheel(900))).toEqual([1, 0]);
    expect(countZoomSteps(0, turnInFirefox(5))).toEqual([1, 0]);
    expect(countZoomSteps(40, wheel(-30))).toEqual([0, 10]);
    expect(scroll(60, wheel(2))).toBe(1);
    expect(scroll(5, wheel(120))).toBe(5);
    expect(scroll(20, wheel(-2, { ctrlKey: true }))).toBe(-2);
  });
});
