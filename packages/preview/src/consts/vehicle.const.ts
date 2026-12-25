import type { TVehicleKind } from "@satd/models";

import type { IVehicleLayout } from "../types/index.ts";

import { EVehicleKind } from "@satd/models";



/**
 * @description
 * The colors that mark the paint of a vehicle in its model file, as red, green and blue: a material of the first
 * takes the first color of the vehicle, and so on to the fourth. Only these three bytes are compared.
 * See "Colors" under "A vehicle" in docs/models.md.
 */
export const PAINT_MARKERS: ReadonlyArray<readonly [number, number, number]> = [[60, 255, 0], [255, 0, 175], [0, 255, 255], [255, 0, 255]];

/**
 * @description
 * The colors that mark the four lamps of a vehicle on a material that uses the texture of the lamps:
 * front left, front right, rear left and rear right. The game makes such a material white before it draws.
 */
export const LAMP_MARKERS: ReadonlyArray<readonly [number, number, number]> = [[255, 175, 0], [0, 255, 200], [185, 255, 0], [255, 60, 0]];

/**
 * @description
 * The name of the texture of a vehicle's lamps, which is in the dictionary all vehicles share
 */
export const LAMP_TEXTURE = "vehiclelights128";

/**
 * @description
 * The name of the texture the game lays dirt on a vehicle with. A material that uses it gets one of 16 versions
 * of it instead, by how dirty the vehicle is.
 */
export const DIRT_TEXTURE = "vehiclegrunge256";

/**
 * @description
 * How many versions of the dirt texture the game makes. Version 0 is white, and each next one lets more
 * of the texture through.
 */
export const DIRT_LEVELS = 16;

/**
 * @description
 * The names of the frames of the extras of a vehicle, which the game takes out of the model.
 * It puts up to two of them back by chance when it makes a vehicle, and none is drawn here.
 */
export const EXTRA_FRAMES: ReadonlySet<string> = new Set(["extra1", "extra2", "extra3", "extra4", "extra5", "extra6"]);

/**
 * @description
 * The square of the distance from which the game draws the low detail body of a vehicle in the place of its parts:
 * 99 units
 */
export const LOW_DETAIL_SQUARED = 2 * 70 * 70;

/**
 * @description
 * The same for a plane and a train: 212 units
 */
export const LARGE_LOW_DETAIL_SQUARED = 2 * 150 * 150;

/**
 * @description
 * The square of the distance beyond which the game leaves out some of the parts of a car that face away
 * from the camera: 20 units
 */
export const FAR_SIDE_SQUARED = 20 * 20;

/**
 * @description
 * What a part that faces away is left out by, beside a door, which is always left out: the square of its number
 * is above this share of the square of the distance
 */
export const FAR_SIDE_SHARE = 0.1;

/**
 * @description
 * What takes the place of the number of a windscreen in the key the held atomics of a vehicle are drawn by,
 * which puts it just after the chassis
 */
export const WINDSCREEN_KEY = -0.0001;

/**
 * @description
 * The size of the wheel a vehicle's own file holds: a wheel of the definition line is as many times wider as it is larger
 */
export const MODELED_WHEEL_SIZE = 0.7;

/**
 * @description
 * Where the second wheel of a double rear wheel sits along the x of its wheel frame
 */
export const DOUBLE_WHEEL_OFFSET = -0.25 * 1.15;

/**
 * @description
 * How many times as wide a wheel is for each of the four handling flags that make it narrower or wider,
 * from the lowest flag of a group up. The first that is set counts.
 */
export const WHEEL_WIDTHS: ReadonlyArray<number> = [0.65, 0.8, 1.1, 1.25];

/**
 * @description
 * The lowest of the four handling flags on the width of a front wheel
 */
export const FRONT_WHEEL_FLAG = 0x100;

/**
 * @description
 * The lowest of the four handling flags on the width of a rear wheel
 */
export const REAR_WHEEL_FLAG = 0x1000;

/**
 * @description
 * The model flag of a van, whose rear doors open at the back
 */
export const VAN_FLAG = 0x1;

/**
 * @description
 * The model flag of a vehicle with double rear wheels
 */
export const DOUBLE_REAR_WHEELS_FLAG = 0x20000000;

/**
 * @description
 * The model flag that adds the height of the camera to the number of the boot
 */
export const HIGH_BOOT_FLAG = 0x80000000;

/**
 * @description
 * The Kart, whose wheels are three times as wide again
 */
export const KART_MODEL = 571;

/**
 * @description
 * How many times as wide the wheels of the Kart are
 */
export const KART_WHEEL_WIDTH = 3;

/**
 * @description
 * The Combine Harvester, whose middle wheels have a size and a height of their own
 */
export const COMBINE_MODEL = 532;

/**
 * @description
 * The size of the middle wheels of the Combine Harvester
 */
export const COMBINE_WHEEL_SIZE = 1.7;

/**
 * @description
 * How much of what its middle wheels are larger than its rear ones the Combine Harvester lifts them by
 */
export const COMBINE_WHEEL_LIFT = 0.45;

/**
 * @description
 * The RC Bandit, whose collision sphere the game gives a radius of its own
 */
export const RC_BANDIT_MODEL = 441;

/**
 * @description
 * The radius of the collision sphere of the RC Bandit, whatever its file says
 */
export const RC_BANDIT_RADIUS = 2;

/**
 * @description
 * The wheel frames everything that is built on a car has beside the one that holds the wheel
 */
const CAR_WHEELS = ["wheel_rm_dummy", "wheel_rb_dummy", "wheel_lf_dummy", "wheel_lm_dummy", "wheel_lb_dummy"];

/**
 * @description
 * The four door frames, which every kind that is built on a car can be damaged at
 */
const DOORS = ["door_rf_dummy", "door_rr_dummy", "door_lf_dummy", "door_lr_dummy"];

/**
 * @description
 * The body parts of a car that can be damaged beside its doors
 */
const PANELS = ["bump_front_dummy", "bump_rear_dummy", "wing_rf_dummy", "wing_lf_dummy", "bonnet_dummy", "boot_dummy", "windscreen_dummy"];

/**
 * @description
 * The frame of the windscreen of what is built on a car, whose atomics the game marks as glass
 */
const WINDSCREEN = "windscreen_dummy";

/**
 * @description
 * What a kind of vehicle that has no wheels of a car and no part that can be damaged is built by: nothing
 */
const PLAIN: IVehicleLayout = { parts: [], glass: [], wheel: null, wheels: [], placesWheels: false, hasCarSuspension: false, copy: null };

/**
 * @description
 * What the kinds that are built on a car share: the wheel on the right front frame, copied onto the five others
 */
const ON_WHEELS: IVehicleLayout = { ...PLAIN, wheel: "wheel_rf_dummy", wheels: CAR_WHEELS, placesWheels: true, hasCarSuspension: true };

/**
 * @description
 * What the game does with the frames of each kind of vehicle, from the list of frame names it keeps for the kind
 */
export const VEHICLE_LAYOUTS: Readonly<Record<TVehicleKind, IVehicleLayout>> = {
  [EVehicleKind.CAR]: { ...ON_WHEELS, parts: [...DOORS, ...PANELS, "exhaust_ok"], glass: [WINDSCREEN] },
  [EVehicleKind.MONSTER_TRUCK]: { ...ON_WHEELS, parts: [...DOORS, ...PANELS, "loadbay", "misc_a"], glass: [WINDSCREEN], hasCarSuspension: false },
  [EVehicleKind.QUAD]: { ...ON_WHEELS, parts: [...DOORS, "body_front_dummy", "body_rear_dummy", "suspension_rf", "suspension_lf", "rear_axle", "handlebars", "misc_a", "misc_b"] },
  [EVehicleKind.HELICOPTER]: {
    ...ON_WHEELS,
    parts: [...DOORS, "static_rotor", "moving_rotor", "static_rotor2", "moving_rotor2", "rudder", "elevators", "misc_a", "misc_b", "misc_c", "misc_d"],
    glass: ["static_rotor", "moving_rotor", "moving_rotor2"],
  },
  [EVehicleKind.PLANE]: {
    ...ON_WHEELS,
    parts: [...DOORS, "static_prop", "moving_prop", "static_prop2", "moving_prop2", "rudder", "elevator_l", "elevator_r", "aileron_l", "aileron_r"],
    glass: [...DOORS, "static_prop", "moving_prop", "static_prop2", "moving_prop2"],
  },
  [EVehicleKind.BOAT]: { ...PLAIN, glass: ["moving_prop", "moving_prop2", "windscreen_hi_ok"] },
  [EVehicleKind.TRAIN]: {
    ...PLAIN,
    parts: ["door_lf_dummy", "door_rf_dummy"],
    wheel: "wheel_rf1_dummy",
    wheels: ["wheel_rf2_dummy", "wheel_rf3_dummy", "wheel_rb1_dummy", "wheel_rb2_dummy", "wheel_rb3_dummy", "wheel_lf1_dummy", "wheel_lf2_dummy", "wheel_lf3_dummy", "wheel_lb1_dummy", "wheel_lb2_dummy", "wheel_lb3_dummy"],
    copy: ["bogie_front", "bogie_rear"],
  },
  [EVehicleKind.FAKE_HELICOPTER]: { ...PLAIN, parts: ["chassis_dummy"], glass: ["toprotor", "backrotor"] },
  [EVehicleKind.FAKE_PLANE]: { ...PLAIN, glass: ["propeller"] },
  [EVehicleKind.BIKE]: PLAIN,
  [EVehicleKind.BMX]: PLAIN,
  [EVehicleKind.TRAILER]: { ...ON_WHEELS, parts: [...DOORS, ...PANELS, "exhaust_ok", "misc_a", "misc_b", "misc_c"], glass: [WINDSCREEN], hasCarSuspension: false },
};

/**
 * @description
 * The frames of the rotors and the propellers that turn, on the kinds of vehicle that have them.
 * The game makes the atomic of each clear while the vehicle stands still, as one that was just made does.
 */
export const TURNING_FRAMES: ReadonlySet<string> = new Set(["moving_rotor", "moving_rotor2", "moving_prop", "moving_prop2"]);
