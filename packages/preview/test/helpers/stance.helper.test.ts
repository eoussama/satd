import type { IVector3 } from "@satd/model";
import type { IClump, IFrame, IMatrix, IVehicleDefinition } from "@satd/models";

import type { IVehicleHandling } from "../../src/types/source.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { EAxis } from "../../src/enums/axis.enum.ts";
import { toRotationMatrix, transformPoint } from "../../src/helpers/matrix.helper.ts";
import { findStance } from "../../src/helpers/stance.helper.ts";
import { buildClump, buildFrame } from "../builders/clump.builder.ts";
import { buildVehicle } from "../builders/definition.builder.ts";
import { moveTo, toList } from "../builders/matrix.builder.ts";
import { buildCollisionBytes } from "../builders/source.builder.ts";



/**
 * @description
 * A handling line that lets a vehicle sink by a tenth: from 0.2 above the frame of its front wheel it goes down
 * three quarters of its travel of 0.4
 */
const SOFT: IVehicleHandling = { suspensionForce: 1, suspensionUpperLimit: 0.2, suspensionLowerLimit: -0.2, modelFlags: 0, handlingFlags: 0 };

/**
 * @description
 * The length of an arm that reaches one unit across and a tenth down
 */
const REACH = Math.hypot(1, 0.1);

/**
 * @description
 * The four wheel frames of a car, each two units ahead or behind and one to the side
 */
const WHEELS: ReadonlyArray<IFrame> = [
  buildFrame("wheel_rf_dummy", 0, moveTo(1, 2, -0.4)),
  buildFrame("wheel_lf_dummy", 0, moveTo(-1, 2, -0.4)),
  buildFrame("wheel_rb_dummy", 0, moveTo(1, -2, -0.4)),
  buildFrame("wheel_lb_dummy", 0, moveTo(-1, -2, -0.4)),
];

/**
 * @description
 * Build the model file of a vehicle that has nothing but frames, all below its root
 *
 * @param frames - The frames beside the root
 * @param values - What else the file holds
 * @returns The clump
 */
function buildFrames(frames: ReadonlyArray<IFrame>, values: Partial<IClump> = {}): IClump {
  return buildClump([buildFrame("root"), ...frames], [], [], values);
}

/**
 * @description
 * Find where the game puts a frame of a vehicle, which has to be one it moves
 *
 * @param clump - The model file of the vehicle
 * @param definition - Its definition
 * @param name - The name of the frame
 * @param handling - Its handling line
 * @returns Where the frame is in its parent
 */
function find(clump: IClump, definition: IVehicleDefinition, name: string, handling: IVehicleHandling = SOFT): IMatrix {
  const matrix = findStance(clump, definition, handling).get(name);

  invariant(isDefined(matrix), `The game moves ${name}`);

  return matrix;
}

/**
 * @description
 * Place a point by a matrix and round it to four decimals
 *
 * @param point - The point
 * @param matrix - The matrix
 * @returns The x, the y and the z of the point
 */
function place(point: Partial<IVector3>, matrix: IMatrix): ReadonlyArray<number> {
  return toList(transformPoint({ x: 0, y: 0, z: 0, ...point }, matrix)).map(value => Math.round(value * 1e4) / 1e4 + 0);
}

describe("findStance", () => {
  describe("the parts with a turn of their own", () => {
    it("should put the turn of the game in the place of the one of the file, and leave the part where it is", () => {
      const tilted = { ...toRotationMatrix(EAxis.Y, 90), position: { x: 1, y: 2, z: 3 } };
      const clump = buildFrames([buildFrame("static_prop", 0, tilted), buildFrame("chassis", 0, tilted)]);
      const stance = findStance(clump, buildVehicle(593, EVehicleKind.PLANE), null);

      expect([...stance.entries()]).toEqual([["static_prop", moveTo(1, 2, 3)]]);
    });

    it("should find a part without regard to case", () => {
      expect(findStance(buildFrames([buildFrame("Static_Prop", 0, moveTo(1, 2, 3))]), buildVehicle(593, EVehicleKind.PLANE), null).get("static_prop")).toEqual(moveTo(1, 2, 3));
    });

    it("should raise the gun of the Rhino a little, and turn the nozzles of the Hydra down", () => {
      const gun = find(buildFrames([buildFrame("misc_b", 0, moveTo(0, 1, 1))]), buildVehicle(432), "misc_b");
      const nozzle = find(buildFrames([buildFrame("wheel_lm_dummy", 0, moveTo(-1, 0, 0))]), buildVehicle(520, EVehicleKind.PLANE), "wheel_lm_dummy");

      // The tip of a gun four units long is raised by the sine of a twentieth of a radian for each unit.
      expect(place({ y: 4 }, gun)).toEqual([0, 4.995, 1.1999]);

      // What points back in the file points down.
      expect(place({ y: -1 }, nozzle)).toEqual([-1, 0, -1]);
    });

    it("should hang the chassis of a car that swings straight, and leave that of any other", () => {
      const clump = buildFrames([...WHEELS, buildFrame("chassis", 0, toRotationMatrix(EAxis.Z, 10))]);

      expect(find(clump, buildVehicle(426), "chassis", { ...SOFT, handlingFlags: 0x10000000 })).toEqual(moveTo(0, 0, 0));
      expect(findStance(clump, buildVehicle(411), SOFT).has("chassis")).toBe(false);
      expect(findStance(clump, buildVehicle(487, EVehicleKind.HELICOPTER), { ...SOFT, handlingFlags: 0x10000000 }).has("chassis")).toBe(false);
    });
  });

  describe("what follows the wheels", () => {
    it("should place the wheels by the suspension", () => {
      const stance = findStance(buildFrames(WHEELS), buildVehicle(411), SOFT);

      expect([...stance.keys()]).toEqual(["wheel_rf_dummy", "wheel_rb_dummy", "wheel_lf_dummy", "wheel_lb_dummy"]);
      expect(place({}, stance.get("wheel_lf_dummy") ?? moveTo(0, 0, 0))).toEqual([-1, 2, -0.5]);
    });

    it("should turn what reaches to an axle so that its end is at the height of the wheels", () => {
      const truck = buildFrames([...WHEELS, buildFrame("transmission_f", 0, moveTo(0, 1, -0.4)), buildFrame("transmission_r", 0, moveTo(0, -1, -0.4))]);
      const definition = buildVehicle(444, EVehicleKind.MONSTER_TRUCK);

      expect(place({ y: REACH }, find(truck, definition, "transmission_f"))).toEqual([0, 2, -0.5]);
      expect(place({ y: -REACH }, find(truck, definition, "transmission_r"))).toEqual([0, -2, -0.5]);
    });

    it("should bend an arm along its length so that its end is at the wheel it holds", () => {
      const arms = [["misc_a", -1, 2], ["misc_b", 1, 2], ["misc_c", -1, -2], ["misc_d", 1, -2]] as const;
      const hotknife = buildFrames([...WHEELS, ...arms.map(([name, x, y]) => buildFrame(name, 0, moveTo(x / 2, y, -0.4)))]);

      for (const [name, x, y] of arms) {
        expect(place({ x: x / 2 }, find(hotknife, buildVehicle(434), name))).toEqual([x, y, -0.5]);
      }

      const injection = buildFrames([...WHEELS, buildFrame("misc_b", 0, moveTo(-0.5, 1, -0.4)), buildFrame("misc_d", 0, moveTo(0, -1, -0.4))]);

      expect(place({ x: -0.5, y: 1 }, find(injection, buildVehicle(424), "misc_b"))).toEqual([-1, 2, -0.5]);
      expect(place({ y: -REACH }, find(injection, buildVehicle(424), "misc_d"))).toEqual([0, -2, -0.5]);
    });

    it("should turn the arms of a quad bike so that each ends at its wheel", () => {
      const quad = buildFrames([...WHEELS, buildFrame("suspension_lf", 0, moveTo(0, 2, -0.4)), buildFrame("suspension_rf", 0, moveTo(0, 2, -0.4))]);
      const definition = buildVehicle(471, EVehicleKind.QUAD);

      expect(place({ x: -REACH }, find(quad, definition, "suspension_lf"))).toEqual([-1, 2, -0.5]);
      expect(place({ x: REACH }, find(quad, definition, "suspension_rf"))).toEqual([1, 2, -0.5]);
    });

    it("should leave what follows a wheel the file does not have", () => {
      expect(findStance(buildFrames([buildFrame("transmission_f", 0), buildFrame("transmission_r", 0)]), buildVehicle(444, EVehicleKind.MONSTER_TRUCK), SOFT).size).toBe(0);
      expect(findStance(buildFrames([buildFrame("misc_a", 0)]), buildVehicle(434), SOFT).size).toBe(0);
      expect(findStance(buildFrames([buildFrame("suspension_lf", 0)]), buildVehicle(471, EVehicleKind.QUAD), SOFT).size).toBe(0);
    });
  });

  describe("the supports of a trailer", () => {
    const collision = buildCollisionBytes({ min: [-1, -5, -1], max: [1, 3, 1], radius: 5 });
    const wheels = [buildFrame("wheel_lf_dummy", 0, moveTo(-1, -2, -0.4)), buildFrame("wheel_lb_dummy", 0, moveTo(-1, -4, -0.4))];

    it("should lower the supports to where they hold their half of the weight", () => {
      const stand = (y: number, z: number): ReadonlyArray<number> => place({}, find(buildFrames([...wheels, buildFrame("misc_a", 0, moveTo(0, y, z))], { collision }), buildVehicle(435, EVehicleKind.TRAILER), "misc_a"));

      // The wheels are as far behind as the supports are ahead, so each carry half. The wheels sink to 0.55 below the origin
      // and the road is 0.9 below it. A support is 1.9 / (1 - 0.5 / 3) long from the top of the box, which is 2.28.
      expect(stand(3, 0)).toEqual([0, 3, -1.28]);

      // Halfway back, half of that and half of the height above the road.
      expect(stand(1.5, 0)).toEqual([0, 1.5, -1.09]);

      // One that is lower than that in its file stays there.
      expect(stand(3, -2)).toEqual([0, 3, -2]);
    });

    it("should leave the baggage trailers, a trailer with no supports, and one with no collision box or no wheels", () => {
      const support = buildFrame("misc_a", 0, moveTo(0, 3, 0));
      const definition = buildVehicle(435, EVehicleKind.TRAILER);

      expect(findStance(buildFrames([...wheels, support], { collision }), buildVehicle(606, EVehicleKind.TRAILER), SOFT).has("misc_a")).toBe(false);
      expect(findStance(buildFrames(wheels, { collision }), definition, SOFT).has("misc_a")).toBe(false);
      expect(findStance(buildFrames([...wheels, support]), definition, SOFT).has("misc_a")).toBe(false);
      expect(findStance(buildFrames([support], { collision }), definition, SOFT).has("misc_a")).toBe(false);
    });
  });

  describe("a bike", () => {
    const tilted = toRotationMatrix(EAxis.X, 20);
    const bike = buildFrames([
      buildFrame("chassis_dummy", 0, moveTo(0, 0, 0.05)),
      buildFrame("forks_front", 1, { ...tilted, position: { x: 0, y: 0.6, z: 0.1 } }),
      buildFrame("wheel_front", 2, moveTo(0.01, 0.1, -0.3)),
      buildFrame("mudguard", 2, { ...tilted, position: { x: 0, y: 0, z: 0 } }),
      buildFrame("forks_rear", 1, moveTo(0, -0.3, -0.1)),
      buildFrame("wheel_rear", 5, moveTo(0, -0.4, 0)),
    ]);
    const straight = { ...bike, frames: bike.frames.map(frame => frame.name === "forks_front" ? { ...frame, matrix: moveTo(0, 0.6, 0.1) } : frame) };

    it("should slide the front wheel down along its fork with its mudguard, and swing the rear one down with its arm", () => {
      const definition = buildVehicle(461, EVehicleKind.BIKE, { model: 45, frontSize: 0.6, rearSize: 0.6 });
      const stance = findStance(straight, definition, SOFT);

      expect(stance.get("chassis_dummy")).toEqual(moveTo(0, 0, 0));
      expect(stance.get("forks_front")).toEqual(moveTo(0, 0.6, 0.1));

      // The wheel is 0.1 ahead of the fork and 0.3 below it. It sinks by 0.1, and by as much ahead for a fork at 45 degrees.
      // The game measured all of it with the chassis 0.05 up.
      expect(place({}, find(straight, definition, "wheel_front"))).toEqual([0.01, 0.2, -0.4]);
      expect(place({}, find(straight, definition, "mudguard"))).toEqual([0.01, 0.2, -0.4]);
      expect(stance.get("mudguard")?.up).toEqual(tilted.up);

      // The rear wheel is 0.1 higher than the front one, so it sinks by 0.2, which is half of its arm: a turn of 30 degrees.
      expect(place({ y: -0.4 }, find(straight, definition, "forks_rear"))).toEqual([0, -0.6464, -0.3]);
      expect(stance.get("wheel_rear")).toEqual(moveTo(0, -0.4, 0));
    });

    it("should take the turn of the file from the fork", () => {
      expect(find(bike, buildVehicle(448, EVehicleKind.BIKE), "forks_front")).toEqual(moveTo(0, 0.6, 0.1));
    });

    it("should pose a bike that has neither a mudguard nor an arm for its rear wheel", () => {
      const plain = { ...straight, frames: straight.frames.map(frame => frame.name === "mudguard" || frame.name === "forks_rear" ? { ...frame, name: "part" } : frame) };

      expect([...findStance(plain, buildVehicle(461, EVehicleKind.BIKE), SOFT).keys()].toSorted()).toEqual(["chassis_dummy", "forks_front", "wheel_front", "wheel_rear"]);
    });

    it("should lower and tip the frame of a bicycle in the place of its wheels", () => {
      const bicycle = buildFrames([
        buildFrame("chassis_dummy", 0, moveTo(0, 0, 0.1)),
        buildFrame("forks_front", 1, moveTo(0, 0.4, 0)),
        buildFrame("wheel_front", 2, moveTo(0, 0.1, -0.3)),
        buildFrame("wheel_rear", 1, moveTo(0, -0.5, -0.4)),
      ]);
      const definition = buildVehicle(481, EVehicleKind.BMX, { model: 23, frontSize: 0.6, rearSize: 0.6 });
      const stance = findStance(bicycle, definition, SOFT);

      // The front wheel would sink by 0.1 and the rear one, which is 0.1 lower, by nothing.
      expect(place({}, find(bicycle, definition, "chassis_dummy"))).toEqual([0, 0, -0.05]);
      expect(place({ y: REACH }, find(bicycle, definition, "chassis_dummy"))).toEqual([0, 1, -0.15]);
      expect(stance.get("wheel_front")).toEqual(moveTo(0, 0.1, -0.3));
    });

    it("should leave a bike as its file has it, but for its turns, without its handling line, its wheels or its fork", () => {
      const definition = buildVehicle(461, EVehicleKind.BIKE);

      expect([...findStance(bike, definition, null).keys()]).toEqual(["forks_front", "wheel_rear"]);
      expect([...findStance(bike, buildVehicle(461, EVehicleKind.BIKE, null), SOFT).keys()]).toEqual(["forks_front", "wheel_rear"]);
      expect(findStance(buildFrames([buildFrame("chassis_dummy", 0)]), definition, SOFT).size).toBe(0);
    });

    it("should leave a wheel where the file has it when the suspension gives no number for it", () => {
      const stance = findStance(straight, buildVehicle(461, EVehicleKind.BIKE), { ...SOFT, suspensionForce: 0 });

      expect([...stance.keys()]).toEqual(["forks_front", "wheel_rear", "chassis_dummy"]);
    });
  });
});
