import type { IPreview } from "@satd/model";
import type { IClump, IGeometry, TVehicleKind } from "@satd/models";

import type { IPreviewSubject } from "../../src/types/model-table.type.ts";
import type { IGameState, IPreviewSource } from "../../src/types/source.type.ts";

import { EAtomicFlag, EGeometryFlag, EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { DEFAULT_GAME_STATE } from "../../src/consts/state.const.ts";
import { EPreviewKind } from "../../src/enums/preview-kind.enum.ts";
import { EPreviewProblem } from "../../src/enums/preview-problem.enum.ts";
import { measureLight } from "../../src/helpers/light.helper.ts";
import { transformPoint, transformVector } from "../../src/helpers/matrix.helper.ts";
import { buildVehicleParts } from "../../src/helpers/vehicle.helper.ts";
import { buildAtomic, buildClump, buildFrame, buildMaterial, buildSquare, buildTexturedMaterial } from "../builders/clump.builder.ts";
import { buildObject, buildVehicle } from "../builders/definition.builder.ts";
import { moveTo, toList } from "../builders/matrix.builder.ts";
import { buildCollisionBytes, buildSource } from "../builders/source.builder.ts";
import { buildImage, buildTexture } from "../builders/texture.builder.ts";
import { buildCar, CAR_GEOMETRIES, HANDLING } from "../builders/vehicle.builder.ts";



const ORIGIN = { x: 0, y: 0, z: 0 };
const { wheel, chassis, doorOk, windscreen, lowDetail, bumper } = CAR_GEOMETRIES;

/**
 * @description
 * Round the numbers of a list to four decimals
 *
 * @param values - The numbers
 * @returns The rounded numbers
 */
function round(values: ReadonlyArray<number>): ReadonlyArray<number> {
  return values.map(value => Math.round(value * 1e4) / 1e4 + 0);
}

/**
 * @description
 * Build what a preview of a vehicle shows: no rotation, a zoom of 1 and no colors, unless told otherwise
 *
 * @param values - What differs from that
 * @returns The preview
 */
function buildPreview(values: Partial<IPreview> = {}): IPreview {
  return { model: 411, rotation: ORIGIN, zoom: 1, vehicleColors: [-1, -1], ...values };
}

/**
 * @description
 * Build what the client draws for a vehicle
 *
 * @param vehicleKind - The kind of vehicle
 * @param model - Its model number
 * @returns The subject
 */
function buildSubject(vehicleKind: TVehicleKind = EVehicleKind.CAR, model: number = 411): IPreviewSubject {
  return { kind: EPreviewKind.VEHICLE, model, definition: buildVehicle(model, vehicleKind) };
}

/**
 * @description
 * Build the parts of the car of the tests
 *
 * @param preview - What differs from a preview with no rotation at a zoom of 1
 * @param source - What differs from the car with its handling line
 * @param clump - The model file, when it is not the car as it is built
 * @returns What the client draws
 */
function build(preview: Partial<IPreview> = {}, source: Partial<IPreviewSource> = {}, clump: IClump = buildCar()): ReturnType<typeof buildVehicleParts> {
  return buildVehicleParts(buildSubject(), buildPreview(preview), buildSource(clump, { handling: HANDLING, ...source }));
}

/**
 * @description
 * Give a geometry a material that is not opaque
 *
 * @param geometry - The geometry
 * @returns The same geometry, as glass
 */
function toGlass(geometry: IGeometry): IGeometry {
  return { ...geometry, materials: [buildMaterial({ color: { red: 255, green: 255, blue: 255, alpha: 100 } })] };
}

describe("buildVehicleParts", () => {
  describe("the parts", () => {
    it("should draw the whole versions of the parts, then the copies of the wheel, then what is held back like glass", () => {
      const { parts, issues } = build();

      expect(issues).toEqual([]);
      expect(parts.map(part => part.geometry)).toEqual([wheel, chassis, doorOk, bumper, wheel, wheel, wheel, windscreen]);
    });

    it("should hide a damaged version, an extra and the low detail body", () => {
      const geometries = build().parts.map(part => part.geometry);

      expect(geometries).not.toContain(CAR_GEOMETRIES.doorDamaged);
      expect(geometries).not.toContain(CAR_GEOMETRIES.extra);
      expect(geometries).not.toContain(lowDetail);
    });

    it("should hide what hangs below an extra with it", () => {
      const car = buildCar();
      const clump = { ...car, frames: [...car.frames, buildFrame("rack", 13)], atomics: [...car.atomics, buildAtomic(17, 1)] };

      expect(build({}, {}, clump).parts.filter(part => part.geometry === chassis)).toHaveLength(1);
    });

    it("should leave out an atomic that is not flagged as rendered", () => {
      const car = buildCar();
      const clump = { ...car, atomics: car.atomics.map((atomic, index) => index === 1 ? { ...atomic, flags: EAtomicFlag.COLLISION_TEST } : atomic) };

      expect(build({}, {}, clump).parts.map(part => part.geometry)).not.toContain(chassis);
    });

    it("should stand the vehicle by its collision sphere, and not use the matrix its file gives the root", () => {
      const { parts } = build();

      // A radius of 2 puts the origin 5 units away. The chassis hangs below the root with no matrix of its own.
      expect(toList(transformPoint(ORIGIN, parts[1]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -5, 50]);
    });

    it("should turn the vehicle about its own origin and multiply its distance by the zoom", () => {
      const { parts } = build({ rotation: { x: 0, y: 0, z: 90 }, zoom: 2 });

      expect(toList(transformPoint({ x: 0, y: 1, z: 0 }, parts[1]?.matrix ?? moveTo(0, 0, 0)))).toEqual([-1, -10, 50]);
    });

    it("should hang what is below a part that can be damaged on the frame of the part, and lose the matrix of its own frame", () => {
      const { parts } = build();

      // The frame of the whole door is 0.05 above that of the door, which is at (-1, 0.5, 0): the lift is gone.
      expect(toList(transformPoint(ORIGIN, parts[2]?.matrix ?? moveTo(0, 0, 0)))).toEqual([-1, -4.5, 50]);
    });

    it("should hang an atomic on the outermost part above it", () => {
      const car = buildCar();
      const clump = { ...car, frames: [...car.frames, buildFrame("exhaust_ok", 9, moveTo(5, 5, 5))], atomics: [...car.atomics, buildAtomic(17, 1)] };
      const { parts } = build({}, {}, clump);
      const moved = parts.filter(part => part.geometry === chassis)[1];

      expect(toList(transformPoint(ORIGIN, moved?.matrix ?? moveTo(0, 0, 0)))).toEqual([-1, -4.5, 50]);
    });

    it("should find the frames of a kind without regard to case, and the marks inside a name with regard to it", () => {
      const car = buildCar();
      const loud = { ...car, frames: car.frames.map(frame => ({ ...frame, name: frame.name.includes("_dummy") || frame.name.startsWith("extra") ? frame.name.toUpperCase() : frame.name })) };

      // The windscreen still hangs on a frame of its own whose name starts with small letters, and is held back for it.
      expect(build({}, {}, loud).parts).toEqual(build().parts);

      const marks = { ...car, frames: car.frames.map(frame => ({ ...frame, name: frame.name.replace("_dam", "_DAM").replace("_vlo", "_VLO") })) };
      const { parts } = build({}, {}, marks);

      expect(parts.map(part => part.geometry)).toContain(CAR_GEOMETRIES.doorDamaged);
      expect(parts.map(part => part.geometry)).toContain(lowDetail);
    });

    it("should leave an atomic that hangs below no part on its own frame", () => {
      const car = buildCar();
      const clump = { ...car, frames: [...car.frames, buildFrame("misc_a", 2, moveTo(0, 0, 1))], atomics: [...car.atomics, buildAtomic(17, 1)] };
      const { parts } = build({}, {}, clump);

      expect(toList(transformPoint(ORIGIN, parts.filter(part => part.geometry === chassis)[1]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -5, 51]);
    });

    it("should draw an atomic whose frame the clump does not have at the origin of the world, where the camera does not look", () => {
      const car = buildCar();
      const { parts, issues } = build({}, {}, { ...car, atomics: [...car.atomics, buildAtomic(77, 1)] });
      const stray = parts.filter(part => part.geometry === chassis)[1];

      expect(issues).toEqual([]);
      expect(toList(transformPoint(ORIGIN, stray?.matrix ?? moveTo(1, 1, 1)))).toEqual([0, 0, 0]);
    });

    it("should leave out an atomic whose geometry the clump does not have, and say so", () => {
      const car = buildCar();
      const { parts, issues } = build({}, {}, { ...car, atomics: [...car.atomics, buildAtomic(2, 99)] });

      expect(parts).toHaveLength(8);
      expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_PART, subject: "cart" }]);
    });

    it("should draw nothing for a subject that is no vehicle", () => {
      expect(buildVehicleParts({ kind: EPreviewKind.VEHICLE, model: 411, definition: null }, buildPreview(), buildSource(buildCar()))).toEqual({ parts: [], issues: [] });
      expect(buildVehicleParts({ kind: EPreviewKind.VEHICLE, model: 411, definition: buildObject(411) }, buildPreview(), buildSource(buildCar()))).toEqual({ parts: [], issues: [] });
    });
  });

  describe("the wheels", () => {
    it("should put the one wheel of the file on its four wheel frames, where the file has them and not where the suspension would", () => {
      const wheels = build().parts.filter(part => part.geometry === wheel);
      const places = wheels.map(part => round(toList(transformPoint(ORIGIN, part.matrix))));

      // The wheel of the file on the right front frame, then its copies on the right rear, the left front and the left rear one.
      expect(places).toEqual([[1, -3.5, 49.65], [1, -6.5, 49.7], [-1, -3.5, 49.65], [-1, -6.5, 49.7]]);
    });

    it("should turn a wheel as the file turns its frame, and make none wider by the handling flags or the wheels of the definition", () => {
      const car = buildCar();
      const turned = { right: { x: -1, y: 0, z: 0 }, up: { x: 0, y: -1, z: 0 } };
      const clump = { ...car, frames: car.frames.map(frame => frame.name === "wheel_lf_dummy" ? { ...frame, matrix: { ...frame.matrix, ...turned } } : frame) };
      const subject = { ...buildSubject(), definition: buildVehicle(411, EVehicleKind.CAR, { model: -1, frontSize: 0.84, rearSize: 1.05 }) };
      const { parts } = buildVehicleParts(subject, buildPreview(), buildSource(clump, { handling: HANDLING }));

      expect(parts.filter(part => part.geometry === wheel).map(part => toList(transformVector({ x: 1, y: 0, z: 0 }, part.matrix)))).toEqual([[1, 0, 0], [1, 0, 0], [-1, 0, 0], [1, 0, 0]]);
    });

    it("should leave what the game turns before it draws, such as the turret of the Rhino, as the file has it", () => {
      const car = buildCar();
      const raised = { ...moveTo(0, 0, 1), up: { x: 0, y: 0, z: 1 }, at: { x: 0, y: -1, z: 0 } };
      const clump = { ...car, frames: [...car.frames, buildFrame("misc_a", 1, raised)], atomics: [...car.atomics, buildAtomic(17, 1)] };
      const { parts } = buildVehicleParts(buildSubject(EVehicleKind.CAR, 432), buildPreview(), buildSource(clump, { handling: HANDLING }));

      expect(parts.filter(part => part.geometry === chassis).map(part => toList(transformVector({ x: 0, y: 1, z: 0 }, part.matrix)))).toEqual([[0, 1, 0], [0, 0, 1]]);
    });

    it("should lose the matrix of the frame the wheel was on below its wheel frame", () => {
      const first = build().parts[0];

      expect(round(toList(transformPoint(ORIGIN, first?.matrix ?? moveTo(0, 0, 0))))[0]).toBe(1);
    });

    it("should give a second wheel to every wheel frame but the two front ones on a vehicle with double rear wheels", () => {
      const wheels = build({}, { handling: { ...HANDLING, modelFlags: 0x20000000 } }).parts.filter(part => part.geometry === wheel);
      const places = wheels.map(part => Math.round(transformPoint(ORIGIN, part.matrix).x * 1e3) / 1e3);

      // The second wheel sits 0.2875 back along the x of its frame. The frames of this car are not turned, on either side.
      expect(places).toEqual([1, 1, 0.713, -1, -1, -1.287]);
    });

    it("should copy the wheel of the right front frame itself when it hangs there", () => {
      const car = buildCar();
      const clump = { ...car, atomics: car.atomics.map((atomic, index) => index === 0 ? buildAtomic(3, 0) : atomic) };

      expect(build({}, {}, clump).parts.filter(part => part.geometry === wheel)).toHaveLength(4);
    });

    it("should copy no wheel for a model whose wheel frame holds none", () => {
      const car = buildCar();

      expect(build({}, {}, { ...car, atomics: car.atomics.slice(1) }).parts.map(part => part.geometry)).not.toContain(wheel);
    });

    it("should draw the same wheels without the handling line, and say that it is missing", () => {
      const { parts, issues } = build({}, { handling: null });

      expect(parts).toEqual(build().parts);
      expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_HANDLING, subject: "CART" }]);
    });

    it("should not ask for the handling line of a vehicle that has no wheels of a car", () => {
      const boat = buildClump([buildFrame("boat"), buildFrame("boat_hi", 0)], [chassis], [buildAtomic(1, 0)]);

      expect(buildVehicleParts(buildSubject(EVehicleKind.BOAT, 446), buildPreview(), buildSource(boat)).issues).toEqual([]);
    });

    it("should hide the copy of the wheel the game hides on the Shamal and on the Stuntplane", () => {
      const places = (model: number): ReadonlyArray<number> => {
        const { parts } = buildVehicleParts(buildSubject(EVehicleKind.PLANE, model), buildPreview(), buildSource(buildCar(), { handling: HANDLING }));

        return parts.filter(part => part.geometry === wheel).flatMap(part => round(toList(transformPoint(ORIGIN, part.matrix))).slice(0, 2));
      };

      // A radius of 2 puts the origin 5 units away, and the wheels 1.5 in front of it and behind it.
      expect(places(593)).toEqual([1, -3.5, 1, -6.5, -1, -3.5, -1, -6.5]);
      expect(places(519)).toEqual([1, -3.5, 1, -6.5, -1, -6.5]);
      expect(places(513)).toEqual([1, -3.5, -1, -3.5]);
    });

    it("should draw the road wheels of the Rhino in the place of its two middle wheels, after everything that is not held back", () => {
      const car = buildCar();
      const tank = { ...car, frames: [...car.frames, buildFrame("wheel_rm_dummy", 1, moveTo(1, 0, -0.3)), buildFrame("wheel_lm_dummy", 1, moveTo(-1, 0, -0.3))] };
      const { parts, issues } = buildVehicleParts(buildSubject(EVehicleKind.CAR, 432), buildPreview(), buildSource(tank, { handling: HANDLING }));
      const wheels = parts.filter(part => part.geometry === wheel).map(part => round(toList(transformPoint(ORIGIN, part.matrix))));

      expect(issues).toEqual([]);
      expect(parts.map(part => part.geometry)).toEqual([wheel, chassis, doorOk, bumper, wheel, wheel, wheel, wheel, wheel, wheel, wheel, wheel, wheel, wheel, wheel, windscreen]);

      // The four wheels at the corners, where the file has them, then four road wheels on the left and four on the right, 0.6 apart. A road wheel
      // hangs 0.35 below the top of the travel of a wheel: 0.44 below the origin a fifth of the way back, where the frames
      // are 0.34 down, and 0.41 below it four fifths of the way back.
      expect(wheels.slice(0, 4)).toEqual([[1, -3.5, 49.65], [1, -6.5, 49.7], [-1, -3.5, 49.65], [-1, -6.5, 49.7]]);
      expect(wheels.slice(4)).toEqual([
        [-1, -4.1, 49.56],
        [-1, -4.7, 49.57],
        [-1, -5.3, 49.58],
        [-1, -5.9, 49.59],
        [1, -4.1, 49.56],
        [1, -4.7, 49.57],
        [1, -5.3, 49.58],
        [1, -5.9, 49.59],
      ]);
    });

    it("should draw no road wheels without the handling line, nor for a Rhino whose wheel frame holds no wheel", () => {
      const car = buildCar();
      const subject = buildSubject(EVehicleKind.CAR, 432);
      const unsprung = buildVehicleParts(subject, buildPreview(), buildSource(car));
      const bare = buildVehicleParts(subject, buildPreview(), buildSource({ ...car, atomics: car.atomics.slice(1) }, { handling: HANDLING }));

      expect(unsprung.parts.filter(part => part.geometry === wheel)).toHaveLength(4);
      expect(bare.parts.map(part => part.geometry)).not.toContain(wheel);
    });

    it("should stand the road wheels of a Rhino whose wheel frames hang on no other where the world begins", () => {
      const car = buildCar();
      const loose = { ...car, frames: car.frames.map(frame => frame.name === "wheel_lb_dummy" ? { ...frame, parent: null } : frame) };
      const { parts } = buildVehicleParts(buildSubject(EVehicleKind.CAR, 432), buildPreview(), buildSource(loose, { handling: HANDLING }));
      const [first] = parts.filter(part => part.geometry === wheel).slice(4);

      expect(round(toList(transformPoint(ORIGIN, first?.matrix ?? moveTo(0, 0, 0))))).toEqual([-1, 0.9, -0.44]);
    });

    it("should copy the wheels of a train and its second bogie", () => {
      const bogie = buildSquare(1.5);
      const train = buildClump(
        [buildFrame("train"), buildFrame("wheel_rf1_dummy", 0, moveTo(1, 3, 0)), buildFrame("wheel_lb3_dummy", 0, moveTo(-1, -3, 0)), buildFrame("bogie_front", 0, moveTo(0, 3, 0)), buildFrame("bogie_rear", 0, moveTo(0, -3, 0))],
        [wheel, bogie],
        [buildAtomic(1, 0), buildAtomic(3, 1)],
      );
      const { parts, issues } = buildVehicleParts(buildSubject(EVehicleKind.TRAIN, 538), buildPreview(), buildSource(train));

      expect(issues).toEqual([]);
      expect(parts.map(part => part.geometry)).toEqual([wheel, bogie, wheel, bogie]);
      expect(parts.map(part => toList(transformPoint(ORIGIN, part.matrix)))).toEqual([[1, 2, 50], [0, 2, 50], [-1, -4, 50], [0, -4, 50]]);
    });
  });

  describe("far and near", () => {
    it("should draw the low detail body and the wheels alone from 99 units on", () => {
      // The car stands 5 units away at a zoom of 1: 19.7 times that is 98.5 units, and 19.8 times is 99.
      expect(build({ zoom: 19.7 }).parts.map(part => part.geometry)).not.toContain(lowDetail);
      expect(build({ zoom: 19.8 }).parts.map(part => part.geometry)).toEqual([wheel, lowDetail, wheel, wheel, wheel]);
    });

    it("should draw the parts of a plane out to 212 units", () => {
      const parts = (zoom: number): ReadonlyArray<IGeometry> => buildVehicleParts(buildSubject(EVehicleKind.PLANE, 593), buildPreview({ zoom }), buildSource(buildCar(), { handling: HANDLING })).parts.map(part => part.geometry);

      expect(parts(42)).toContain(chassis);
      expect(parts(42.5)).not.toContain(chassis);
      expect(parts(42.5)).toContain(lowDetail);
    });

    it("should leave nothing out up to 20 units", () => {
      expect(build({ zoom: 4, rotation: { x: 0, y: 0, z: 180 } }).parts.map(part => part.geometry)).toEqual([wheel, chassis, doorOk, bumper, wheel, wheel, wheel, windscreen]);
    });

    it("should leave out a door that faces away beyond 20 units", () => {
      // The left door is on the far side when the front swings to the right, and on the near side when it swings to the left.
      expect(build({ zoom: 5, rotation: { x: 0, y: 0, z: 90 } }).parts.map(part => part.geometry)).not.toContain(doorOk);
      expect(build({ zoom: 5, rotation: { x: 0, y: 0, z: -90 } }).parts.map(part => part.geometry)).toContain(doorOk);
    });

    it("should leave out the right door when the right side faces away", () => {
      const car = buildCar();
      const clump = { ...car, frames: [...car.frames, buildFrame("door_rf_dummy", 1, moveTo(1, 0.5, 0))], atomics: [...car.atomics, buildAtomic(17, 1)] };
      const count = (z: number): number => build({ zoom: 5, rotation: { x: 0, y: 0, z } }, {}, clump).parts.filter(part => part.geometry === chassis).length;

      // The right side is on the near side when the front swings to the right, and on the far side when it swings to the left.
      expect(count(90)).toBe(2);
      expect(count(-90)).toBe(1);
    });

    it("should leave out the front bumper and the windscreen of a car that is seen from behind, beyond 20 units", () => {
      const behind = build({ zoom: 5, rotation: { x: 0, y: 0, z: 180 } }).parts.map(part => part.geometry);
      const ahead = build({ zoom: 5 }).parts.map(part => part.geometry);

      expect(behind).not.toContain(bumper);
      expect(behind).not.toContain(windscreen);
      expect(ahead).toContain(bumper);
      expect(ahead).toContain(windscreen);
    });

    it("should leave out a rear bumper, an exhaust and a boot of a car that is seen from the front, beyond 20 units", () => {
      const car = buildCar();
      const frames = [...car.frames, buildFrame("bump_rear_dummy", 1, moveTo(0, -2, 0)), buildFrame("exhaust_ok", 1, moveTo(0, -2, 0)), buildFrame("boot_dummy", 1, moveTo(0, -2, 0))];
      const clump = { ...car, frames, atomics: [...car.atomics, buildAtomic(17, 1), buildAtomic(18, 1), buildAtomic(19, 1)] };
      const count = (preview: Partial<IPreview>): number => build(preview, {}, clump).parts.filter(part => part.geometry === chassis).length;

      expect(count({ zoom: 5 })).toBe(1);
      expect(count({ zoom: 5, rotation: { x: 0, y: 0, z: 180 } })).toBe(4);
    });

    it("should count the height of the camera over the boot of a vehicle whose handling line asks for it", () => {
      const car = buildCar();
      const clump = { ...car, frames: [...car.frames, buildFrame("boot_dummy", 1, moveTo(0, -2, 0))], atomics: [...car.atomics, buildAtomic(17, 1)] };
      const high = { ...HANDLING, modelFlags: 0x80000000 };
      const count = (handling: typeof HANDLING): number => build({ zoom: 5, rotation: { x: 80, y: 0, z: 180 } }, { handling }, clump).parts.filter(part => part.geometry === chassis).length;

      // Seen from behind and from well below, the boot faces the camera by its rear and away by its top.
      expect(count(HANDLING)).toBe(2);
      expect(count(high)).toBe(1);
    });

    it("should take the rear doors of a van to face the rear", () => {
      const car = buildCar();
      const clump = { ...car, frames: [...car.frames, buildFrame("door_lr_dummy", 1, moveTo(-1, -1, 0))], atomics: [...car.atomics, buildAtomic(17, 1)] };
      const count = (modelFlags: number, z: number): number => build({ zoom: 5, rotation: { x: 0, y: 0, z } }, { handling: { ...HANDLING, modelFlags } }, clump).parts.filter(part => part.geometry === chassis).length;

      // Seen from behind, the left rear door of a car is on edge and counts as facing away. That of a van faces the camera.
      expect(count(0, 180)).toBe(1);
      expect(count(0x1, 180)).toBe(2);

      // Seen from the left, the door of a car faces the camera. That of a van, which lies toward the rear, faces away.
      expect(count(0, -90)).toBe(2);
      expect(count(0x1, -90)).toBe(1);
    });

    it("should leave out the parts of another kind by the sides the game gives the frames of that kind", () => {
      const parts = (kind: TVehicleKind, z: number): ReadonlyArray<IGeometry> => buildVehicleParts(buildSubject(kind, 500), buildPreview({ zoom: 5, rotation: { x: 0, y: 0, z } }), buildSource(buildCar(), { handling: HANDLING })).parts.map(part => part.geometry);

      // A trailer has the doors and the bumpers of a car.
      expect(parts(EVehicleKind.TRAILER, 90)).not.toContain(doorOk);
      expect(parts(EVehicleKind.TRAILER, -90)).toContain(doorOk);
      expect(parts(EVehicleKind.TRAILER, 180)).not.toContain(bumper);

      // The doors of a helicopter are never left out, and it has no bumper to leave out.
      expect(parts(EVehicleKind.HELICOPTER, 90)).toContain(doorOk);
      expect(parts(EVehicleKind.HELICOPTER, 180)).toContain(bumper);

      // The game gives no frame of a bike a side.
      expect(parts(EVehicleKind.BIKE, 90)).toContain(doorOk);
      expect(parts(EVehicleKind.BIKE, 180)).toContain(bumper);
    });

    it("should leave out what faces away on a plane only beyond 50 units, and then all of it that is not held back", () => {
      const rudder = buildSquare(0.9);
      const count = (zoom: number, z: number, geometry: IGeometry): number => {
        const plane = buildClump([buildFrame("plane"), buildFrame("chassis", 0), buildFrame("rudder", 0, moveTo(0, -2, 0))], [chassis, geometry], [buildAtomic(1, 0), buildAtomic(2, 1)], { collision: buildCollisionBytes({ radius: 2 }) });

        return buildVehicleParts(buildSubject(EVehicleKind.PLANE, 593), buildPreview({ zoom, rotation: { x: 0, y: 0, z } }), buildSource(plane, { handling: HANDLING })).parts.length;
      };

      // Seen from the front at 45 units, the rudder at the rear faces away, and it is drawn.
      expect(count(9, 0, rudder)).toBe(2);

      // At 55 units it is not.
      expect(count(11, 0, rudder)).toBe(1);

      // Turned so that the rudder faces away by a little, less than a tenth of the square of the distance,
      // it is still left out, where a held one is left out only when it faces away by more than that.
      expect(count(11, 80, rudder)).toBe(1);
      expect(count(11, 80, toGlass(rudder))).toBe(2);
      expect(count(11, 0, toGlass(rudder))).toBe(1);

      // A car leaves out a part that is not flat only by that tenth, held back or not.
      const bumped = (z: number): ReadonlyArray<IGeometry> => build({ zoom: 5, rotation: { x: 0, y: 0, z } }).parts.map(part => part.geometry);

      expect(bumped(100)).toContain(bumper);
      expect(bumped(180)).not.toContain(bumper);
    });

    it("should leave nothing of a boat out, however far it is", () => {
      const prop = buildSquare(0.9);
      const boat = buildClump([buildFrame("boat"), buildFrame("boat_hi", 0), buildFrame("static_prop", 0, moveTo(0, -2, 0))], [chassis, prop], [buildAtomic(1, 0), buildAtomic(2, 1)], { collision: buildCollisionBytes({ radius: 8 }) });
      const { parts } = buildVehicleParts(buildSubject(EVehicleKind.BOAT, 446), buildPreview(), buildSource(boat));

      // The boat stands 25.5 units away, with its propeller at the rear.
      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -25.5, 50]);
      expect(parts.map(part => part.positions)).toEqual([chassis.positions, prop.positions]);
    });
  });

  describe("what is held back", () => {
    it("should hold back an atomic on a frame whose name starts with windscreen, and one with a material that is not opaque", () => {
      const car = buildCar();
      const clump = { ...car, geometries: car.geometries.map(geometry => geometry === doorOk ? toGlass(doorOk) : geometry) };
      const names = build({}, {}, clump).parts.map(part => part.geometry.positions[0]);

      // The door now comes after the bumper and the copies of the wheel.
      expect(names.slice(0, 6)).toEqual([wheel, chassis, bumper, wheel, wheel, wheel].map(geometry => geometry.positions[0]));
      expect(names.slice(6).sort()).toEqual([doorOk.positions[0], windscreen.positions[0]].sort());
    });

    it("should draw a held door that faces away before the windscreen, and one that faces the camera after it", () => {
      const car = buildCar();
      const glass = toGlass(doorOk);
      const clump = { ...car, geometries: car.geometries.map(geometry => geometry === doorOk ? glass : geometry) };
      const order = (z: number): ReadonlyArray<IGeometry> => build({ rotation: { x: 0, y: 0, z } }, {}, clump).parts.slice(6).map(part => part.geometry);

      expect(order(90)).toEqual([glass, windscreen]);
      expect(order(-90)).toEqual([windscreen, glass]);
    });

    it("should draw held atomics with the same key in the order of the clump's list", () => {
      const car = buildCar();
      const glass = toGlass(chassis);
      const clump = { ...car, geometries: [...car.geometries, glass], frames: [...car.frames, buildFrame("misc_a", 1), buildFrame("misc_b", 1)], atomics: [...car.atomics, buildAtomic(17, 8), buildAtomic(18, 8)] };
      const held = build({}, {}, clump).parts.slice(7);

      // Two atomics on frames the game has no number for have the key of the chassis, above that of the windscreen.
      expect(held.map(part => part.geometry)).toEqual([glass, glass, windscreen]);
    });

    it("should draw nothing of what a boat holds back, which is only what the game marks as glass on it", () => {
      const hull = toGlass(buildSquare(3));
      const cabin = toGlass(buildSquare(1));
      const screen = toGlass(windscreen);
      const boat = buildClump(
        [buildFrame("boat"), buildFrame("boat_hi", 0), buildFrame("windscreen_hi_ok", 0), buildFrame("static_prop", 0), buildFrame("boat_vlo", 0), buildFrame("cabin", 0)],
        [hull, screen, doorOk, lowDetail, cabin, windscreen],
        [buildAtomic(1, 0), buildAtomic(2, 1), buildAtomic(3, 2), buildAtomic(4, 3), buildAtomic(5, 4), buildAtomic(2, 5)],
        { collision: buildCollisionBytes({ radius: 2 }) },
      );
      const { parts } = buildVehicleParts(buildSubject(EVehicleKind.BOAT, 446), buildPreview({ zoom: 3 }), buildSource(boat));

      // The hull and the cabin are drawn in their turn though a material of each is not opaque: neither is marked as glass.
      // The windscreen whose materials are opaque is drawn too. The one with a material that is not goes to the list
      // a preview never draws.
      expect(parts.map(part => part.positions)).toEqual([hull.positions, doorOk.positions, cabin.positions, windscreen.positions]);

      // A boat stands five and a half units and two and a half radii away, whatever the zoom.
      expect(toList(transformPoint(ORIGIN, parts[0]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -10.5, 50]);
    });

    it("should draw what a vehicle other than a car marks as glass just after its chassis", () => {
      const rotor = toGlass(doorOk);
      const canopy = toGlass(bumper);
      const heli = buildClump([buildFrame("heli"), buildFrame("static_rotor", 0), buildFrame("chassis", 0), buildFrame("canopy", 0)], [rotor, chassis, canopy], [buildAtomic(1, 0), buildAtomic(2, 1), buildAtomic(3, 2)]);
      const order = (kind: TVehicleKind): ReadonlyArray<Float32Array> => buildVehicleParts(buildSubject(kind, 500), buildPreview(), buildSource(heli, { handling: HANDLING })).parts.map(part => part.positions);

      // The canopy has the key of the chassis and the rotor a hair less: the rotor comes after it, though its atomic comes first.
      expect(order(EVehicleKind.HELICOPTER)).toEqual([chassis.positions, canopy.positions, rotor.positions]);

      // A train marks none of these frames: all three have the key of the chassis, and keep the order of the file.
      expect(order(EVehicleKind.TRAIN)).toEqual([chassis.positions, rotor.positions, canopy.positions]);
    });

    it("should draw a held part of any kind before the chassis when it faces away, and after it when it faces the camera", () => {
      const car = buildCar();
      const clump = { ...car, geometries: car.geometries.map(geometry => geometry === doorOk ? toGlass(doorOk) : geometry === chassis ? toGlass(chassis) : geometry) };
      const order = (kind: TVehicleKind, z: number): ReadonlyArray<number> => {
        const { parts } = buildVehicleParts(buildSubject(kind, 500), buildPreview({ rotation: { x: 0, y: 0, z } }), buildSource(clump, { handling: HANDLING }));

        return parts.filter(part => part.geometry.materials[0]?.color.alpha === 100).map(part => part.geometry.positions[0] ?? 0);
      };

      // The left door of a helicopter is on the far side when the front swings to the right.
      expect(order(EVehicleKind.HELICOPTER, 90)).toEqual([0.5, 2]);
      expect(order(EVehicleKind.HELICOPTER, -90)).toEqual([2, 0.5]);

      // A plane marks its doors as glass: they come just after the chassis, whichever way they face.
      expect(order(EVehicleKind.PLANE, 90)).toEqual([2, 0.5]);
      expect(order(EVehicleKind.PLANE, -90)).toEqual([2, 0.5]);

      // The game gives no frame of a bike a side: the two keep the order of the file.
      expect(order(EVehicleKind.BIKE, 90)).toEqual([2, 0.5]);
    });

    it("should hold back the atomics of a plane and of a train by their materials alone", () => {
      const glass = toGlass(doorOk);
      const plane = buildClump([buildFrame("plane"), buildFrame("windscreen_ok", 0), buildFrame("chassis", 0), buildFrame("canopy", 0)], [windscreen, chassis, glass], [buildAtomic(3, 2), buildAtomic(1, 0), buildAtomic(2, 1)]);

      for (const kind of [EVehicleKind.PLANE, EVehicleKind.FAKE_PLANE, EVehicleKind.TRAIN]) {
        const { parts } = buildVehicleParts(buildSubject(kind, 500), buildPreview(), buildSource(plane, { handling: HANDLING }));

        expect(parts.map(part => part.geometry)).toEqual([windscreen, chassis, glass]);
      }
    });

    it("should not draw a rotor or a propeller that turns, nor what its file hangs below its frame", () => {
      for (const [vehicleKind, model, still, moving] of [[EVehicleKind.HELICOPTER, 487, "static_rotor", "moving_rotor"], [EVehicleKind.PLANE, 593, "static_prop", "moving_prop"]] as const) {
        const clump = buildClump(
          [buildFrame("root"), buildFrame("chassis", 0), buildFrame(still, 0, moveTo(0, 0, 2)), buildFrame(moving, 0), buildFrame(`${moving}2`, 0), buildFrame("blades", 3)],
          [chassis, wheel],
          [buildAtomic(1, 0), buildAtomic(2, 1), buildAtomic(3, 1), buildAtomic(4, 1), buildAtomic(5, 1)],
        );
        const { parts } = buildVehicleParts(buildSubject(vehicleKind, model), buildPreview(), buildSource(clump, { handling: HANDLING }));

        expect(parts.map(part => part.positions)).toEqual([chassis.positions, wheel.positions]);
        expect(toList(transformPoint(ORIGIN, parts[1]?.matrix ?? moveTo(0, 0, 0)))).toEqual([0, -1, 52]);
      }
    });

    it("should draw what a car has on a frame with the name of a rotor, which is no part of a car", () => {
      const clump = buildClump([buildFrame("root"), buildFrame("moving_rotor", 0)], [chassis], [buildAtomic(1, 0)]);

      expect(build({}, {}, clump).parts.map(part => part.geometry)).toEqual([chassis]);
    });

    it("should make a rotor and a propeller that stand still opaque, in their turn among what is held back, and have their materials tint them", () => {
      const blade = buildSquare(3, { flags: EGeometryFlag.LIGHT, materials: [buildMaterial({ color: { red: 10, green: 20, blue: 30, alpha: 100 } })] });
      const frames = [buildFrame("craft"), buildFrame("chassis", 0), buildFrame("static_rotor", 0), buildFrame("static_rotor2", 0), buildFrame("static_prop", 0), buildFrame("static_prop2", 0)];
      const craft = buildClump(frames, [chassis, blade], [buildAtomic(2, 1), buildAtomic(3, 1), buildAtomic(4, 1), buildAtomic(5, 1), buildAtomic(1, 0)], { collision: buildCollisionBytes({ radius: 2 }) });
      const count = (kind: TVehicleKind): ReadonlyArray<number> => {
        const { parts } = buildVehicleParts(buildSubject(kind, 500), buildPreview(), buildSource(craft, { handling: HANDLING }));
        const opaque = parts.filter(part => part.materials[0]?.color.red === 10 && part.materials[0]?.color.alpha === 255);

        // A part that is made opaque has its materials tint it, and one that is left as it is does not.
        expect(parts.filter(part => (part.geometry.flags & EGeometryFlag.MODULATE) !== 0)).toEqual(opaque);

        return [parts.length, opaque.length];
      };

      // The chassis and the four blades are drawn, and a kind makes opaque the two blades that are its own.
      expect(count(EVehicleKind.HELICOPTER)).toEqual([5, 2]);
      expect(count(EVehicleKind.PLANE)).toEqual([5, 2]);
      expect(count(EVehicleKind.BOAT)).toEqual([5, 2]);
      expect(count(EVehicleKind.CAR)).toEqual([5, 0]);
    });
  });

  describe("the paint", () => {
    const painted = buildSquare(2, {
      flags: EGeometryFlag.LIGHT | EGeometryFlag.MODULATE,
      materials: [
        buildMaterial({ color: { red: 60, green: 255, blue: 0, alpha: 255 } }),
        buildMaterial({ color: { red: 255, green: 0, blue: 175, alpha: 255 } }),
        buildMaterial({ color: { red: 0, green: 255, blue: 255, alpha: 255 } }),
        buildTexturedMaterial("vehiclegrunge256"),
        buildTexturedMaterial("badge"),
      ],
    });
    const body = buildClump([buildFrame("cart"), buildFrame("chassis", 0)], [painted], [buildAtomic(1, 0)]);
    const palette = [{ red: 0, green: 0, blue: 0, alpha: 255 }, { red: 245, green: 245, blue: 245, alpha: 255 }, { red: 42, green: 119, blue: 161, alpha: 255 }];
    const grime = buildTexture([buildImage(1, [[100, 100, 100, 255]])], { name: "vehiclegrunge256" });

    it("should paint the vehicle with the two colors of the preview", () => {
      const { parts, issues } = build({ vehicleColors: [1, 2] }, { palette, dictionaries: [[grime], []] }, body);
      const colors = parts[0]?.materials.map(material => material.color) ?? [];

      expect(colors.slice(0, 3)).toEqual([palette[1], palette[2], palette[0]]);
      expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_TEXTURE, subject: "badge" }]);
    });

    it("should keep the colors the game gave the vehicle when the preview sets none", () => {
      const { parts } = build({}, { palette, paint: [2, 1, 1, 0] }, body);

      expect(parts[0]?.materials.map(material => material.color).slice(0, 3)).toEqual([palette[2], palette[1], palette[1]]);
    });

    it("should make paint black whose color the table does not have, and say which number it is", () => {
      const { parts, issues } = build({ vehicleColors: [130, 1] }, { palette }, body);

      expect(parts[0]?.materials[0]?.color).toEqual({ red: 0, green: 0, blue: 0, alpha: 255 });
      expect(issues.filter(issue => issue.problem === EPreviewProblem.MISSING_COLOR)).toEqual([{ problem: EPreviewProblem.MISSING_COLOR, subject: "130" }]);
    });

    it("should not ask for a color no part of the vehicle takes", () => {
      // The fourth color is 0 and the table is empty, but no material of the vehicle marks the fourth color.
      const issues = build({ vehicleColors: [1, 2] }, { palette: [] }, body).issues.filter(issue => issue.problem === EPreviewProblem.MISSING_COLOR);

      expect(issues.map(issue => issue.subject)).toEqual(["1", "2", "0"]);
    });

    it("should draw any vehicle clean, as the client does, whatever dirt its dictionary holds", () => {
      const source = buildSource(body, { handling: HANDLING, palette, dictionaries: [[grime], []] });

      for (const vehicleKind of [EVehicleKind.CAR, EVehicleKind.HELICOPTER]) {
        expect(buildVehicleParts(buildSubject(vehicleKind), buildPreview(), source).parts[0]?.materials[3]?.texture?.levels[0]?.pixels).toEqual(new Uint8Array([255, 255, 255, 255]));
      }
    });

    it("should give a geometry with nothing to light it no texture", () => {
      const unlit = { ...painted, flags: EGeometryFlag.POSITIONS | EGeometryFlag.TEXTURED };
      const { parts } = build({}, { palette, dictionaries: [[grime], []] }, { ...body, geometries: [unlit] });

      expect(parts[0]?.materials.map(material => material.texture)).toEqual([null, null, null, null, null]);
    });

    it("should keep the textures of a geometry that is not lit and has vertex colors", () => {
      const prelit = { ...painted, flags: EGeometryFlag.POSITIONS | EGeometryFlag.TEXTURED | EGeometryFlag.PRELIT, colors: new Uint8Array(16).fill(255) };
      const { parts } = build({}, { palette, dictionaries: [[grime], []] }, { ...body, geometries: [prelit] });

      expect(parts[0]?.materials[3]?.texture).not.toBeNull();
    });
  });

  describe("the highlights", () => {
    const dot = buildTexture([buildImage(1, [[9, 9, 9, 255]])], { name: "vehiclespecdot64" });
    const glossy = buildSquare(2, { materials: [buildMaterial({ highlight: { strength: 0.25, textureName: "vehiclespecdot64" } })] });
    const body = buildClump([buildFrame("cart"), buildFrame("chassis", 0)], [glossy], [buildAtomic(1, 0)]);
    const source = buildSource(body, { handling: HANDLING, dictionaries: [[dot], []] });

    it("should go by how lit the place of the vehicle is", () => {
      const night: IGameState = { ...DEFAULT_GAME_STATE, night: 1 };
      const byDay = buildVehicleParts(buildSubject(), buildPreview(), source);
      const byNight = buildVehicleParts(buildSubject(), buildPreview(), source, night);

      expect(byDay.issues).toEqual([]);
      expect(byDay.parts[0]?.materials[0]?.highlight?.strength).toBeCloseTo(measureLight(buildSubject(), DEFAULT_GAME_STATE) * 1.85 * 0.5, 12);
      expect(byNight.parts[0]?.materials[0]?.highlight?.strength).toBeCloseTo(measureLight(buildSubject(), night) * 1.85 * 0.5, 12);
    });

    it("should be missed when no dictionary has their texture, and that is said", () => {
      const { parts, issues } = buildVehicleParts(buildSubject(), buildPreview(), { ...source, dictionaries: [] });

      expect(parts[0]?.materials[0]?.highlight).toBeNull();
      expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_TEXTURE, subject: "vehiclespecdot64" }]);
    });
  });

  describe("the reflections", () => {
    const band = buildTexture([buildImage(1, [[9, 9, 9, 255]])], { name: "xvehicleenv128" });
    const materials = [buildMaterial({ environmentMap: { strength: 1, usesFrameBufferAlpha: false, texture: { name: "xvehicleenv128", maskName: "" } } })];
    const car = buildCar();
    const glossy = { ...car, geometries: car.geometries.map(geometry => ({ ...geometry, materials })) };
    const source = buildSource(glossy, { handling: HANDLING, dictionaries: [[band], []] });

    it("should go by how lit the place of the vehicle is", () => {
      const { parts, issues } = buildVehicleParts(buildSubject(), buildPreview(), source);
      const strength = Math.trunc(measureLight(buildSubject(), DEFAULT_GAME_STATE) * 1.85 * 24) / 255;

      expect(issues).toEqual([]);
      expect(parts.map(part => part.materials[0]?.reflection?.strength)).toEqual(parts.map(() => strength));
    });

    it("should slide on the first atomic of each geometry alone", () => {
      const { parts } = buildVehicleParts(buildSubject(), buildPreview(), source);
      const wheels = parts.filter(part => part.geometry === glossy.geometries[0]).map(part => part.materials[0]?.reflection?.slide[0]);
      const others = parts.filter(part => part.geometry !== glossy.geometries[0]).map(part => part.materials[0]?.reflection?.slide[0]);

      expect(wheels.slice(1)).toEqual([0, 0, 0]);
      expect(wheels[0]).toBeGreaterThan(0);
      expect(others).toEqual(others.map(() => wheels[0]));
    });

    it("should be left out from 63.6 units on, but for the wheels", () => {
      const count = (zoom: number): readonly [number, number] => {
        const { parts } = buildVehicleParts(buildSubject(), buildPreview({ zoom }), source);

        return [parts.length, parts.filter(part => part.materials[0]?.reflection).length];
      };
      const reach = 0 - (buildVehicleParts(buildSubject(), buildPreview(), source).parts[1]?.matrix.position.y ?? 0);

      // Beyond 20 units the door is left out, which faces away. Of the seven atomics that are left four are wheels.
      expect(count(63.5 / reach)).toEqual([7, 7]);
      expect(count(63.7 / reach)).toEqual([7, 4]);
    });

    it("should be missed when no dictionary has their picture, and that is said", () => {
      const { parts, issues } = buildVehicleParts(buildSubject(), buildPreview(), { ...source, dictionaries: [] });

      expect(parts.every(part => part.materials[0]?.reflection === null)).toBe(true);
      expect(issues).toEqual([{ problem: EPreviewProblem.MISSING_TEXTURE, subject: "xvehicleenv128" }]);
    });
  });
});
