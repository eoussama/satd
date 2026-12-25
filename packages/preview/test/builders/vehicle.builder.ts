import type { IClump, IGeometry } from "@satd/models";

import type { IVehicleHandling } from "../../src/types/source.type.ts";

import { buildAtomic, buildClump, buildFrame, buildSquare } from "./clump.builder.ts";
import { moveTo } from "./matrix.builder.ts";
import { buildCollisionBytes } from "./source.builder.ts";



/**
 * @description
 * The handling line the reference works the wheels of model 411 out with: a force of 1.2, limits of 0.25 and -0.10,
 * and the handling flags C04000, which hold the one that makes a rear wheel a tenth wider
 */
export const HANDLING: IVehicleHandling = { suspensionForce: 1.2, suspensionUpperLimit: 0.25, suspensionLowerLimit: -0.1, modelFlags: 0, handlingFlags: 0xC04000 };

/**
 * @description
 * The geometries of the car built for the tests, each by the name of the frame its atomic is on
 */
export const CAR_GEOMETRIES = {
  wheel: buildSquare(0.35),
  chassis: buildSquare(2),
  doorOk: buildSquare(0.5),
  doorDamaged: buildSquare(0.6),
  windscreen: buildSquare(0.7),
  extra: buildSquare(0.8),
  lowDetail: buildSquare(1.9),
  bumper: buildSquare(0.4),
} as const satisfies Record<string, IGeometry>;

/**
 * @description
 * Build the model file of a small car: a chassis, one wheel below the right front wheel frame and three more
 * wheel frames, a left front door in a whole and a damaged version, a windscreen, a front bumper, an extra
 * and a low detail body. The root and the frames below the parts hold matrices the game does not use.
 *
 * @param collision - The collision model the file carries, if any
 * @returns The clump
 */
export function buildCar(collision: IClump["collision"] = buildCollisionBytes({ radius: 2 })): IClump {
  const { wheel, chassis, doorOk, doorDamaged, windscreen, extra, lowDetail, bumper } = CAR_GEOMETRIES;

  return buildClump(
    [
      buildFrame("cart", null, moveTo(9, 9, 9)),
      buildFrame("chassis_dummy", 0),
      buildFrame("chassis", 1),
      buildFrame("wheel_rf_dummy", 1, moveTo(1, 1.5, -0.35)),
      buildFrame("wheel", 3, moveTo(0.1, 0, 0)),
      buildFrame("wheel_lf_dummy", 1, moveTo(-1, 1.5, -0.35)),
      buildFrame("wheel_rb_dummy", 1, moveTo(1, -1.5, -0.3)),
      buildFrame("wheel_lb_dummy", 1, moveTo(-1, -1.5, -0.3)),
      buildFrame("door_lf_dummy", 1, moveTo(-1, 0.5, 0)),
      buildFrame("door_lf_ok", 8, moveTo(0, 0, 0.05)),
      buildFrame("door_lf_dam", 8),
      buildFrame("windscreen_dummy", 1, moveTo(0, 1, 0.5)),
      buildFrame("windscreen_ok", 11),
      buildFrame("extra1", 1),
      buildFrame("chassis_vlo", 1),
      buildFrame("bump_front_dummy", 1, moveTo(0, 2, 0)),
      buildFrame("bump_front_ok", 15),
    ],
    [wheel, chassis, doorOk, doorDamaged, windscreen, extra, lowDetail, bumper],
    [buildAtomic(4, 0), buildAtomic(2, 1), buildAtomic(9, 2), buildAtomic(10, 3), buildAtomic(12, 4), buildAtomic(13, 5), buildAtomic(14, 6), buildAtomic(16, 7)],
    { collision },
  );
}
