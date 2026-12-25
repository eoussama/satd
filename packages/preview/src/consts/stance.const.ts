import type { TVehicleKind } from "@satd/models";

import type { IAxlePart, ITurnedPart, IWheelArm } from "../types/index.ts";

import { EVehicleKind } from "@satd/models";

import { EAxis } from "../enums/index.ts";



/**
 * @description
 * How far the game raises the gun of a vehicle that was just made: a twentieth of a radian
 */
const GUN_TURN = 0.05 * 180 / Math.PI;

/**
 * @description
 * List parts the game takes the turn of their file from and gives none
 *
 * @param names - The keys of the names of their frames
 * @returns The parts, each with no turn
 */
function level(...names: ReadonlyArray<string>): ReadonlyArray<ITurnedPart> {
  return names.map(name => ({ name, axis: EAxis.X, degrees: 0 }));
}

/**
 * @description
 * The parts whose turn the game replaces on every vehicle of a kind: rotors, propellers, rudders and handlebars,
 * all of which are straight on a vehicle that was just made
 * See "What the game moves before it draws" in docs/models.md.
 */
export const TURNED_PARTS_BY_KIND: Readonly<Partial<Record<TVehicleKind, ReadonlyArray<ITurnedPart>>>> = {
  [EVehicleKind.QUAD]: level("handlebars"),
  [EVehicleKind.HELICOPTER]: level("static_rotor", "static_rotor2"),
  [EVehicleKind.PLANE]: level("static_prop", "static_prop2"),
  [EVehicleKind.BOAT]: level("static_prop", "static_prop2", "boat_rudder_hi", "boat_rearflap_left", "boat_rearflap_right"),
  [EVehicleKind.BIKE]: level("forks_front", "handlebars", "wheel_rear"),
  [EVehicleKind.BMX]: level("forks_front", "handlebars", "wheel_front", "wheel_rear", "chainset", "pedal_l", "pedal_r"),
};

/**
 * @description
 * The parts whose turn the game replaces on one model, by model number: the load of a truck, a hoist, a gun,
 * the headlights that fold away, the legs of a plane. All but the gun, the mixer of the cement truck and the nozzles
 * of the Hydra, which point down, end up with no turn on a vehicle that was just made.
 */
export const TURNED_PARTS_BY_MODEL: ReadonlyMap<number, ReadonlyArray<ITurnedPart>> = new Map([
  [406, level("misc_a")],
  [407, [{ name: "misc_a", axis: EAxis.X, degrees: GUN_TURN }]],
  [430, level("boat_moving_hi")],
  [432, [...level("bonnet_dummy", "misc_a"), { name: "misc_b", axis: EAxis.X, degrees: GUN_TURN }]],
  [443, level("misc_a")],
  [453, level("boat_moving_hi")],
  [454, level("boat_moving_hi")],
  [476, level("gear_l", "gear_r")],
  [477, level("misc_a")],
  [484, level("boat_flap_left")],
  [486, level("misc_a")],
  [519, level("gear_l", "gear_r", "misc_a")],
  [520, [...level("gear_l", "gear_r", "misc_a", "misc_b"), { name: "wheel_lm_dummy", axis: EAxis.X, degrees: 90 }, { name: "wheel_rm_dummy", axis: EAxis.X, degrees: 90 }]],
  [524, [{ name: "misc_a", axis: EAxis.X, degrees: -10 }, { name: "misc_b", axis: EAxis.X, degrees: -10 }]],
  [525, level("misc_a", "misc_b")],
  [531, level("misc_a")],
  [532, level("misc_b", "chassis")],
  [544, level("misc_b")],
  [553, level("gear_l", "gear_r")],
  [577, level("gear_l", "gear_r", "misc_a")],
  [592, level("gear_l", "gear_r", "misc_a", "misc_b")],
  [601, [...level("misc_a"), { name: "misc_b", axis: EAxis.X, degrees: GUN_TURN }]],
  [610, level("misc_b")],
]);

/**
 * @description
 * The handling flag of a vehicle whose chassis swings on its springs. The game replaces the turn of its chassis,
 * which hangs straight on a vehicle that was just made.
 */
export const SWINGING_CHASSIS_FLAG = 0x10000000;

/**
 * @description
 * The parts that reach to an axle on every vehicle of a kind
 */
export const AXLE_PARTS_BY_KIND: Readonly<Partial<Record<TVehicleKind, ReadonlyArray<IAxlePart>>>> = {
  [EVehicleKind.MONSTER_TRUCK]: [{ name: "transmission_f", isFront: true }, { name: "transmission_r", isFront: false }],
  [EVehicleKind.QUAD]: [{ name: "rear_axle", isFront: false }],
};

/**
 * @description
 * The parts that reach to an axle on one model, by model number: the axle of the BF Injection, the two of the Sandking
 * and the header of the Combine Harvester
 */
export const AXLE_PARTS_BY_MODEL: ReadonlyMap<number, ReadonlyArray<IAxlePart>> = new Map([
  [424, [{ name: "misc_d", isFront: false }]],
  [495, [{ name: "misc_a", isFront: true }, { name: "misc_b", isFront: false }]],
  [532, [{ name: "misc_a", isFront: true }]],
]);

/**
 * @description
 * The arms of the four wheels of a car whose suspension lies open
 */
const OPEN_ARMS: ReadonlyArray<IWheelArm> = [
  { name: "misc_a", wheel: "wheel_lf_dummy", axis: EAxis.X },
  { name: "misc_c", wheel: "wheel_lb_dummy", axis: EAxis.X },
  { name: "misc_b", wheel: "wheel_rf_dummy", axis: EAxis.X },
  { name: "misc_d", wheel: "wheel_rb_dummy", axis: EAxis.X },
];

/**
 * @description
 * The arms that hold the wheels of the BF Injection, the Hotknife and the Bandito, by model number
 */
export const WHEEL_ARMS: ReadonlyMap<number, ReadonlyArray<IWheelArm>> = new Map([
  [424, [{ name: "misc_b", wheel: "wheel_lf_dummy", axis: EAxis.Y }, { name: "misc_c", wheel: "wheel_rf_dummy", axis: EAxis.Y }]],
  [434, OPEN_ARMS],
  [568, OPEN_ARMS],
]);

/**
 * @description
 * The force of the springs in the supports of a trailer, which says how far they give under its weight
 */
export const SUPPORT_FORCE = 1.5;
