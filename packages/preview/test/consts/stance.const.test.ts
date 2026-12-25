import { EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { AXLE_PARTS_BY_KIND, AXLE_PARTS_BY_MODEL, SUPPORT_FORCE, SWINGING_CHASSIS_FLAG, TURNED_PARTS_BY_KIND, TURNED_PARTS_BY_MODEL, WHEEL_ARMS } from "../../src/consts/stance.const.ts";
import { EAxis } from "../../src/enums/axis.enum.ts";



/**
 * @description
 * Give the parts of a model that are turned to an angle that is not 0, each with its axis and its angle
 *
 * @param model - The model number
 * @returns The name, the axis and the angle in degrees, to two decimals, of each
 */
function listTurned(model: number): ReadonlyArray<readonly [string, number, number]> {
  return (TURNED_PARTS_BY_MODEL.get(model) ?? []).filter(part => part.degrees !== 0).map(({ name, axis, degrees }) => [name, axis, Math.round(degrees * 100) / 100]);
}

describe("the parts of a vehicle the game moves itself", () => {
  it("should straighten the rotors, the propellers, the rudders and the handlebars of the kinds that have them", () => {
    const parts = Object.entries(TURNED_PARTS_BY_KIND).map(([kind, turned]) => [kind, turned.map(part => part.name)] as const);

    expect(new Map(parts)).toEqual(new Map([
      [EVehicleKind.QUAD, ["handlebars"]],
      [EVehicleKind.HELICOPTER, ["static_rotor", "static_rotor2"]],
      [EVehicleKind.PLANE, ["static_prop", "static_prop2"]],
      [EVehicleKind.BOAT, ["static_prop", "static_prop2", "boat_rudder_hi", "boat_rearflap_left", "boat_rearflap_right"]],
      [EVehicleKind.BIKE, ["forks_front", "handlebars", "wheel_rear"]],
      [EVehicleKind.BMX, ["forks_front", "handlebars", "wheel_front", "wheel_rear", "chainset", "pedal_l", "pedal_r"]],
    ]));
    expect(Object.values(TURNED_PARTS_BY_KIND).flat().every(part => part.degrees === 0)).toBe(true);
  });

  it("should raise a gun by a twentieth of a radian, point the nozzles of the Hydra down and tip the mixer of the cement truck", () => {
    expect(listTurned(407)).toEqual([["misc_a", EAxis.X, 2.86]]);
    expect(listTurned(432)).toEqual([["misc_b", EAxis.X, 2.86]]);
    expect(listTurned(601)).toEqual([["misc_b", EAxis.X, 2.86]]);
    expect(listTurned(520)).toEqual([["wheel_lm_dummy", EAxis.X, 90], ["wheel_rm_dummy", EAxis.X, 90]]);
    expect(listTurned(524)).toEqual([["misc_a", EAxis.X, -10], ["misc_b", EAxis.X, -10]]);
  });

  it("should give the parts of every other model no turn", () => {
    const models = [...TURNED_PARTS_BY_MODEL.keys()];

    expect(models).toEqual([406, 407, 430, 432, 443, 453, 454, 476, 477, 484, 486, 519, 520, 524, 525, 531, 532, 544, 553, 577, 592, 601, 610]);
    expect(models.filter(model => listTurned(model).length > 0)).toEqual([407, 432, 520, 524, 601]);
  });

  it("should know what reaches to an axle, and which arm holds which wheel", () => {
    expect(AXLE_PARTS_BY_KIND[EVehicleKind.MONSTER_TRUCK]).toEqual([{ name: "transmission_f", isFront: true }, { name: "transmission_r", isFront: false }]);
    expect(AXLE_PARTS_BY_KIND[EVehicleKind.QUAD]).toEqual([{ name: "rear_axle", isFront: false }]);
    expect([...AXLE_PARTS_BY_MODEL.keys()]).toEqual([424, 495, 532]);
    expect([...WHEEL_ARMS.keys()]).toEqual([424, 434, 568]);
    expect(WHEEL_ARMS.get(434)?.map(arm => arm.wheel)).toEqual(["wheel_lf_dummy", "wheel_lb_dummy", "wheel_rf_dummy", "wheel_rb_dummy"]);
  });

  it("should have the flag of a chassis that swings and the force of the supports of a trailer", () => {
    expect(SWINGING_CHASSIS_FLAG).toBe(0x10000000);
    expect(SUPPORT_FORCE).toBe(1.5);
  });
});
