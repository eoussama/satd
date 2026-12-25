import type { IColorChannels } from "@satd/model";
import type { TVehicleKind } from "@satd/models";

import type { IVehicleLayout } from "../types/index.ts";

import { EVehicleKind } from "@satd/models";

import { EPartFlag, ESuspension } from "../enums/index.ts";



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
 * The name of the texture of a number plate, which the client puts a texture of its own in the place of
 */
export const PLATE_TEXTURE = "carplate";

/**
 * @description
 * The color the client clears the texture of a number plate to before it writes the text of the plate on it.
 * A vehicle that was given no text, as that of a preview, has the text XYZSR998.
 * See "Number plates" in docs/models.md.
 */
export const PLATE_COLOR: IColorChannels = { red: 0xBE, green: 0xB6, blue: 0xA8, alpha: 0xFF };

/**
 * @description
 * The name of the texture around a number plate, which the game puts one of its three designs in the place of
 */
export const PLATE_BACK_TEXTURE = "carpback";

/**
 * @description
 * The name of the texture of the design the game falls back on: that of San Fierro and of the countryside.
 * It has another for Los Santos and one for Las Venturas and its desert, and goes by where the player is.
 */
export const PLATE_BACK_DESIGN = "plateback1";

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
 * The square of the distance beyond which the game leaves out some of the parts of a vehicle that face away
 * from the camera: 20 units
 */
export const FAR_SIDE_SQUARED = 20 * 20;

/**
 * @description
 * The same for a plane: 50 units
 */
export const LARGE_FAR_SIDE_SQUARED = 50 * 50;

/**
 * @description
 * What the top of a vehicle counts for in the number of a door
 */
export const DOOR_TOP_SHARE = 0.25;

/**
 * @description
 * What the top of a vehicle counts for in the number of a boot that opens high
 */
export const BOOT_TOP_SHARE = 2.5;

/**
 * @description
 * What a part that faces away is left out by, beside a flat one, which is always left out: the square of its number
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
 * The Rhino, whose tracks run over road wheels the game draws between its front and its rear wheels
 */
export const RHINO_MODEL = 432;

/**
 * @description
 * How many road wheels the game draws on each side of the Rhino, evenly spaced between the front wheel
 * and the rear one of that side
 */
export const RHINO_ROAD_WHEELS = 4;

/**
 * @description
 * The wheel frames whose copy of the wheel the game hides when it makes a vehicle of one of three models,
 * by model number: the two middle wheels of the Rhino, which has its road wheels in their place, the front left wheel
 * of the Shamal, whose nose has one wheel, and the two rear wheels of the Stuntplane, whose tail wheel is part of its body
 */
export const HIDDEN_WHEELS: ReadonlyMap<number, ReadonlyArray<string>> = new Map([
  [RHINO_MODEL, ["wheel_lm_dummy", "wheel_rm_dummy"]],
  [519, ["wheel_lf_dummy"]],
  [513, ["wheel_lb_dummy", "wheel_rb_dummy"]],
]);

/**
 * @description
 * The two baggage trailers, which have no supports to rest on: the game sets them on their wheels as it does a car
 */
export const BAGGAGE_TRAILER_MODELS: ReadonlySet<number> = new Set([606, 607]);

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
 * The four wheel frames at the corners of what is built on a car, which a helicopter and a plane place anew
 * each time they are drawn. Any other kind that is built on a car places the two middle ones as well.
 */
const CORNER_WHEELS = ["wheel_rf_dummy", "wheel_rb_dummy", "wheel_lf_dummy", "wheel_lb_dummy"];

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
 * The flags of the four doors of what is built on a car: each on its side, the rear ones at the rear as well,
 * and all of them flat, so that one that faces away is left out however little it does
 */
const DOOR_FLAGS: Readonly<Record<string, number>> = {
  door_rf_dummy: EPartFlag.RIGHT | EPartFlag.FLAT | EPartFlag.FRONT_DOOR,
  door_rr_dummy: EPartFlag.RIGHT | EPartFlag.REAR | EPartFlag.FLAT | EPartFlag.REAR_DOOR,
  door_lf_dummy: EPartFlag.LEFT | EPartFlag.FLAT | EPartFlag.FRONT_DOOR,
  door_lr_dummy: EPartFlag.LEFT | EPartFlag.REAR | EPartFlag.FLAT | EPartFlag.REAR_DOOR,
};

/**
 * @description
 * The flags of the body of what is built on a car, beside its doors
 */
const BODY_FLAGS: Readonly<Record<string, number>> = {
  bump_front_dummy: EPartFlag.FRONT,
  bump_rear_dummy: EPartFlag.REAR,
  boot_dummy: EPartFlag.REAR,
  windscreen_dummy: EPartFlag.FRONT | EPartFlag.GLASS,
};

/**
 * @description
 * What a kind of vehicle that has no wheels of a car and no part that can be damaged is built by: nothing
 */
const PLAIN: IVehicleLayout = { parts: [], flags: {}, wheel: null, wheels: [], placed: [], suspension: ESuspension.NONE, copy: null };

/**
 * @description
 * What the kinds that are built on a car share: the wheel on the right front frame, copied onto the five others
 */
const ON_WHEELS: IVehicleLayout = { ...PLAIN, wheel: "wheel_rf_dummy", wheels: CAR_WHEELS, placed: ["wheel_rf_dummy", ...CAR_WHEELS], suspension: ESuspension.CAR };

/**
 * @description
 * What the game does with the frames of each kind of vehicle, from the list of frame names it keeps for the kind.
 * The wheel frames have a side in those lists too, which nothing reads: a wheel is drawn whichever way it faces.
 */
export const VEHICLE_LAYOUTS: Readonly<Record<TVehicleKind, IVehicleLayout>> = {
  [EVehicleKind.CAR]: {
    ...ON_WHEELS,
    parts: [...DOORS, ...PANELS, "exhaust_ok"],
    flags: {
      ...BODY_FLAGS,
      door_rf_dummy: EPartFlag.RIGHT | EPartFlag.FLAT | EPartFlag.FRONT_DOOR | EPartFlag.TOP,
      door_rr_dummy: EPartFlag.RIGHT | EPartFlag.REAR | EPartFlag.FLAT | EPartFlag.REAR_DOOR | EPartFlag.TOP,
      door_lf_dummy: EPartFlag.LEFT | EPartFlag.FLAT | EPartFlag.FRONT_DOOR | EPartFlag.TOP,
      door_lr_dummy: EPartFlag.LEFT | EPartFlag.REAR | EPartFlag.FLAT | EPartFlag.REAR_DOOR | EPartFlag.TOP,
      boot_dummy: EPartFlag.REAR | EPartFlag.TOP,
      exhaust_ok: EPartFlag.REAR,
    },
  },
  [EVehicleKind.MONSTER_TRUCK]: { ...ON_WHEELS, parts: [...DOORS, ...PANELS, "loadbay", "misc_a"], flags: { ...DOOR_FLAGS, ...BODY_FLAGS }, suspension: ESuspension.MONSTER_TRUCK },
  [EVehicleKind.QUAD]: {
    ...ON_WHEELS,
    parts: [...DOORS, "body_front_dummy", "body_rear_dummy", "suspension_rf", "suspension_lf", "rear_axle", "handlebars", "misc_a", "misc_b"],
    flags: { ...DOOR_FLAGS, body_front_dummy: EPartFlag.FRONT, body_rear_dummy: EPartFlag.REAR, suspension_rf: EPartFlag.FRONT, suspension_lf: EPartFlag.FRONT, rear_axle: EPartFlag.REAR, handlebars: EPartFlag.FRONT },
  },
  [EVehicleKind.HELICOPTER]: {
    ...ON_WHEELS,
    placed: CORNER_WHEELS,
    parts: [...DOORS, "static_rotor", "moving_rotor", "static_rotor2", "moving_rotor2", "rudder", "elevators", "misc_a", "misc_b", "misc_c", "misc_d"],
    flags: {
      door_rf_dummy: EPartFlag.RIGHT | EPartFlag.FRONT_DOOR | EPartFlag.KEPT,
      door_rr_dummy: EPartFlag.RIGHT | EPartFlag.REAR | EPartFlag.REAR_DOOR | EPartFlag.KEPT,
      door_lf_dummy: EPartFlag.LEFT | EPartFlag.FRONT_DOOR | EPartFlag.KEPT,
      door_lr_dummy: EPartFlag.LEFT | EPartFlag.REAR | EPartFlag.REAR_DOOR | EPartFlag.KEPT,
      static_rotor: EPartFlag.GLASS,
      moving_rotor: EPartFlag.GLASS,
      static_rotor2: EPartFlag.RIGHT,
      moving_rotor2: EPartFlag.RIGHT | EPartFlag.GLASS,
      rudder: EPartFlag.REAR,
      elevators: EPartFlag.REAR,
    },
  },
  [EVehicleKind.PLANE]: {
    ...ON_WHEELS,
    placed: CORNER_WHEELS,
    suspension: ESuspension.PLANE,
    parts: [...DOORS, "static_prop", "moving_prop", "static_prop2", "moving_prop2", "rudder", "elevator_l", "elevator_r", "aileron_l", "aileron_r"],
    flags: {
      door_rf_dummy: EPartFlag.GLASS | EPartFlag.KEPT,
      door_rr_dummy: EPartFlag.GLASS | EPartFlag.KEPT,
      door_lf_dummy: EPartFlag.GLASS | EPartFlag.KEPT,
      door_lr_dummy: EPartFlag.GLASS | EPartFlag.KEPT,
      static_prop: EPartFlag.FRONT | EPartFlag.GLASS,
      moving_prop: EPartFlag.FRONT | EPartFlag.GLASS,
      static_prop2: EPartFlag.FRONT | EPartFlag.GLASS,
      moving_prop2: EPartFlag.FRONT | EPartFlag.GLASS,
      rudder: EPartFlag.REAR,
      elevator_l: EPartFlag.REAR,
      elevator_r: EPartFlag.REAR,
    },
  },
  [EVehicleKind.BOAT]: {
    ...PLAIN,
    flags: { static_prop: EPartFlag.REAR, moving_prop: EPartFlag.REAR | EPartFlag.GLASS, static_prop2: EPartFlag.REAR, moving_prop2: EPartFlag.REAR | EPartFlag.GLASS, windscreen_hi_ok: EPartFlag.GLASS },
  },
  [EVehicleKind.TRAIN]: {
    ...PLAIN,
    parts: ["door_lf_dummy", "door_rf_dummy"],
    flags: { door_lf_dummy: EPartFlag.LEFT, door_rf_dummy: EPartFlag.RIGHT },
    wheel: "wheel_rf1_dummy",
    wheels: ["wheel_rf2_dummy", "wheel_rf3_dummy", "wheel_rb1_dummy", "wheel_rb2_dummy", "wheel_rb3_dummy", "wheel_lf1_dummy", "wheel_lf2_dummy", "wheel_lf3_dummy", "wheel_lb1_dummy", "wheel_lb2_dummy", "wheel_lb3_dummy"],
    copy: ["bogie_front", "bogie_rear"],
  },
  [EVehicleKind.FAKE_HELICOPTER]: { ...PLAIN, parts: ["chassis_dummy"], flags: { toprotor: EPartFlag.GLASS, backrotor: EPartFlag.GLASS } },
  [EVehicleKind.FAKE_PLANE]: { ...PLAIN, flags: { propeller: EPartFlag.FRONT | EPartFlag.GLASS } },
  [EVehicleKind.BIKE]: { ...PLAIN, suspension: ESuspension.BIKE },
  [EVehicleKind.BMX]: { ...PLAIN, suspension: ESuspension.BIKE },
  [EVehicleKind.TRAILER]: { ...ON_WHEELS, parts: [...DOORS, ...PANELS, "exhaust_ok", "misc_a", "misc_b", "misc_c"], flags: { ...DOOR_FLAGS, ...BODY_FLAGS, exhaust_ok: EPartFlag.REAR }, suspension: ESuspension.TRAILER },
};

/**
 * @description
 * The frames of the rotors and the propellers that turn, on the kinds of vehicle that have them.
 * The game makes the atomic of each clear while the vehicle stands still, as one that was just made does.
 */
export const TURNING_FRAMES: ReadonlySet<string> = new Set(["moving_rotor", "moving_rotor2", "moving_prop", "moving_prop2"]);

/**
 * @description
 * The frames of the rotors of a helicopter and of the propellers of a plane and of a boat that stand still.
 * The game makes the materials of each opaque while the vehicle stands still, and has their colors count.
 */
export const STILL_FRAMES: ReadonlySet<string> = new Set(["static_rotor", "static_rotor2", "static_prop", "static_prop2"]);
