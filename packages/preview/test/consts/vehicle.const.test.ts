import type { TVehicleKind } from "@satd/models";

import { EVehicleKind } from "@satd/models";
import { describe, expect, it } from "vitest";

import { BAGGAGE_TRAILER_MODELS, BOOT_TOP_SHARE, COMBINE_MODEL, COMBINE_WHEEL_LIFT, COMBINE_WHEEL_SIZE, DOOR_TOP_SHARE, DOUBLE_REAR_WHEELS_FLAG, DOUBLE_WHEEL_OFFSET, EXTRA_FRAMES, FAR_SIDE_SHARE, FAR_SIDE_SQUARED, FRONT_WHEEL_FLAG, HIDDEN_WHEELS, HIGH_BOOT_FLAG, KART_MODEL, KART_WHEEL_WIDTH, LAMP_MARKERS, LAMP_TEXTURE, LARGE_FAR_SIDE_SQUARED, LARGE_LOW_DETAIL_SQUARED, LOW_DETAIL_SQUARED, MODELED_WHEEL_SIZE, PAINT_MARKERS, PLATE_BACK_DESIGN, PLATE_BACK_TEXTURE, PLATE_COLOR, PLATE_TEXTURE, RC_BANDIT_MODEL, RC_BANDIT_RADIUS, REAR_WHEEL_FLAG, RHINO_MODEL, RHINO_ROAD_WHEELS, STILL_FRAMES, TURNING_FRAMES, VAN_FLAG, VEHICLE_LAYOUTS, WHEEL_WIDTHS, WINDSCREEN_KEY } from "../../src/consts/vehicle.const.ts";
import { EPartFlag } from "../../src/enums/part-flag.enum.ts";
import { ESuspension } from "../../src/enums/suspension.enum.ts";



describe("the constants of a vehicle", () => {
  it("should have the two textures of a number plate, and what is drawn for each", () => {
    expect([PLATE_TEXTURE, PLATE_BACK_TEXTURE, PLATE_BACK_DESIGN]).toEqual(["carplate", "carpback", "plateback1"]);
    expect(PLATE_COLOR).toEqual({ red: 190, green: 182, blue: 168, alpha: 255 });
  });

  it("should mark the four colors of the paint", () => {
    expect(PAINT_MARKERS).toEqual([[60, 255, 0], [255, 0, 175], [0, 255, 255], [255, 0, 255]]);
  });

  it("should mark the four lamps on the texture of the lamps", () => {
    expect(LAMP_MARKERS).toEqual([[255, 175, 0], [0, 255, 200], [185, 255, 0], [255, 60, 0]]);
    expect(LAMP_TEXTURE).toBe("vehiclelights128");
  });

  it("should name the six extras", () => {
    expect([...EXTRA_FRAMES]).toEqual(["extra1", "extra2", "extra3", "extra4", "extra5", "extra6"]);
  });

  it("should draw the low detail body from 99 units, and from 212 for a plane and a train", () => {
    expect(Math.sqrt(LOW_DETAIL_SQUARED)).toBeCloseTo(98.99, 2);
    expect(Math.sqrt(LARGE_LOW_DETAIL_SQUARED)).toBeCloseTo(212.13, 2);
  });

  it("should leave far side parts out beyond 20 units, and beyond 50 for a plane, by a tenth of the square of the distance", () => {
    expect(FAR_SIDE_SQUARED).toBe(400);
    expect(LARGE_FAR_SIDE_SQUARED).toBe(2500);
    expect(FAR_SIDE_SHARE).toBe(0.1);
    expect(DOOR_TOP_SHARE).toBe(0.25);
    expect(BOOT_TOP_SHARE).toBe(2.5);
  });

  it("should put the windscreen just after the chassis", () => {
    expect(WINDSCREEN_KEY).toBe(-0.0001);
  });

  it("should hold the numbers of a wheel", () => {
    expect(MODELED_WHEEL_SIZE).toBe(0.7);
    expect(DOUBLE_WHEEL_OFFSET).toBeCloseTo(-0.2875, 10);
    expect(WHEEL_WIDTHS).toEqual([0.65, 0.8, 1.1, 1.25]);
    expect(FRONT_WHEEL_FLAG).toBe(0x100);
    expect(REAR_WHEEL_FLAG).toBe(0x1000);
  });

  it("should hold the model flags a preview goes by", () => {
    expect(VAN_FLAG).toBe(0x1);
    expect(DOUBLE_REAR_WHEELS_FLAG).toBe(0x20000000);
    expect(HIGH_BOOT_FLAG).toBe(0x80000000);
  });

  it("should hold the three models with rules of their own", () => {
    expect([KART_MODEL, KART_WHEEL_WIDTH]).toEqual([571, 3]);
    expect([COMBINE_MODEL, COMBINE_WHEEL_SIZE, COMBINE_WHEEL_LIFT]).toEqual([532, 1.7, 0.45]);
    expect([RC_BANDIT_MODEL, RC_BANDIT_RADIUS]).toEqual([441, 2]);
  });

  it("should have a layout for each of the twelve kinds of vehicle", () => {
    expect(Object.keys(VEHICLE_LAYOUTS).sort()).toEqual(Object.values(EVehicleKind).sort());
  });

  it("should copy the wheel of the right front frame onto the five others for what is built on a car", () => {
    for (const kind of [EVehicleKind.CAR, EVehicleKind.MONSTER_TRUCK, EVehicleKind.QUAD, EVehicleKind.HELICOPTER, EVehicleKind.PLANE, EVehicleKind.TRAILER]) {
      expect(VEHICLE_LAYOUTS[kind].wheel).toBe("wheel_rf_dummy");
      expect(VEHICLE_LAYOUTS[kind].wheels).toEqual(["wheel_rm_dummy", "wheel_rb_dummy", "wheel_lf_dummy", "wheel_lm_dummy", "wheel_lb_dummy"]);
      expect(VEHICLE_LAYOUTS[kind].parts).toContain("door_lf_dummy");
    }
  });

  it("should place all six wheels of what is built on a car, and the four at the corners of a helicopter and of a plane", () => {
    const corners = ["wheel_rf_dummy", "wheel_rb_dummy", "wheel_lf_dummy", "wheel_lb_dummy"];

    for (const kind of [EVehicleKind.CAR, EVehicleKind.MONSTER_TRUCK, EVehicleKind.QUAD, EVehicleKind.TRAILER]) {
      expect(VEHICLE_LAYOUTS[kind].placed).toEqual(["wheel_rf_dummy", "wheel_rm_dummy", "wheel_rb_dummy", "wheel_lf_dummy", "wheel_lm_dummy", "wheel_lb_dummy"]);
    }

    expect(VEHICLE_LAYOUTS[EVehicleKind.HELICOPTER].placed).toEqual(corners);
    expect(VEHICLE_LAYOUTS[EVehicleKind.PLANE].placed).toEqual(corners);
  });

  it("should give the Rhino four road wheels a side and hide the copies of the wheel the game hides", () => {
    expect([RHINO_MODEL, RHINO_ROAD_WHEELS]).toEqual([432, 4]);
    expect([...HIDDEN_WHEELS]).toEqual([[432, ["wheel_lm_dummy", "wheel_rm_dummy"]], [519, ["wheel_lf_dummy"]], [513, ["wheel_lb_dummy", "wheel_rb_dummy"]]]);
  });

  it("should know the two baggage trailers, which have no supports", () => {
    expect([...BAGGAGE_TRAILER_MODELS]).toEqual([606, 607]);
  });

  it("should set each kind on its wheels by the rule the game has for it", () => {
    expect(Object.fromEntries(Object.values(EVehicleKind).map(kind => [kind, VEHICLE_LAYOUTS[kind].suspension]))).toEqual({
      car: ESuspension.CAR,
      mtruck: ESuspension.MONSTER_TRUCK,
      quad: ESuspension.CAR,
      heli: ESuspension.CAR,
      plane: ESuspension.PLANE,
      boat: ESuspension.NONE,
      train: ESuspension.NONE,
      f_heli: ESuspension.NONE,
      f_plane: ESuspension.NONE,
      bike: ESuspension.BIKE,
      bmx: ESuspension.BIKE,
      trailer: ESuspension.TRAILER,
    });
  });

  it("should take the parts of a car that can be damaged", () => {
    expect(VEHICLE_LAYOUTS[EVehicleKind.CAR].parts).toEqual(["door_rf_dummy", "door_rr_dummy", "door_lf_dummy", "door_lr_dummy", "bump_front_dummy", "bump_rear_dummy", "wing_rf_dummy", "wing_lf_dummy", "bonnet_dummy", "boot_dummy", "windscreen_dummy", "exhaust_ok"]);
  });

  it("should give a train twelve wheels and a second bogie", () => {
    expect(VEHICLE_LAYOUTS[EVehicleKind.TRAIN].wheel).toBe("wheel_rf1_dummy");
    expect(VEHICLE_LAYOUTS[EVehicleKind.TRAIN].wheels).toHaveLength(11);
    expect(VEHICLE_LAYOUTS[EVehicleKind.TRAIN].copy).toEqual(["bogie_front", "bogie_rear"]);
    expect(VEHICLE_LAYOUTS[EVehicleKind.TRAIN].placed).toEqual([]);
  });

  it("should leave a boat, a bike and a bicycle as their files have them", () => {
    for (const kind of [EVehicleKind.BOAT, EVehicleKind.BIKE, EVehicleKind.BMX, EVehicleKind.FAKE_PLANE]) {
      expect(VEHICLE_LAYOUTS[kind]).toMatchObject({ parts: [], wheel: null, wheels: [], placed: [], copy: null });
    }

    expect(VEHICLE_LAYOUTS[EVehicleKind.FAKE_HELICOPTER].parts).toEqual(["chassis_dummy"]);
  });

  it("should mark as glass the frames the game marks for each kind", () => {
    const glass = (kind: TVehicleKind): ReadonlyArray<string> => Object.entries(VEHICLE_LAYOUTS[kind].flags).filter(([, flags]) => (flags & EPartFlag.GLASS) !== 0).map(([name]) => name);

    expect(Object.fromEntries(Object.values(EVehicleKind).map(kind => [kind, glass(kind)]))).toEqual({
      car: ["windscreen_dummy"],
      mtruck: ["windscreen_dummy"],
      quad: [],
      heli: ["static_rotor", "moving_rotor", "moving_rotor2"],
      plane: ["door_rf_dummy", "door_rr_dummy", "door_lf_dummy", "door_lr_dummy", "static_prop", "moving_prop", "static_prop2", "moving_prop2"],
      boat: ["moving_prop", "moving_prop2", "windscreen_hi_ok"],
      train: [],
      f_heli: ["toprotor", "backrotor"],
      f_plane: ["propeller"],
      bike: [],
      bmx: [],
      trailer: ["windscreen_dummy"],
    });
  });

  it("should give the doors of a car their side, their end and a share of the top, and call them flat", () => {
    const { flags } = VEHICLE_LAYOUTS[EVehicleKind.CAR];

    expect(flags).toEqual({
      door_rf_dummy: EPartFlag.RIGHT | EPartFlag.FLAT | EPartFlag.FRONT_DOOR | EPartFlag.TOP,
      door_rr_dummy: EPartFlag.RIGHT | EPartFlag.REAR | EPartFlag.FLAT | EPartFlag.REAR_DOOR | EPartFlag.TOP,
      door_lf_dummy: EPartFlag.LEFT | EPartFlag.FLAT | EPartFlag.FRONT_DOOR | EPartFlag.TOP,
      door_lr_dummy: EPartFlag.LEFT | EPartFlag.REAR | EPartFlag.FLAT | EPartFlag.REAR_DOOR | EPartFlag.TOP,
      bump_front_dummy: EPartFlag.FRONT,
      bump_rear_dummy: EPartFlag.REAR,
      boot_dummy: EPartFlag.REAR | EPartFlag.TOP,
      windscreen_dummy: EPartFlag.FRONT | EPartFlag.GLASS,
      exhaust_ok: EPartFlag.REAR,
    });
  });

  it("should give what is built on a car the sides of a car without the share of the top", () => {
    const doors = {
      door_rf_dummy: EPartFlag.RIGHT | EPartFlag.FLAT | EPartFlag.FRONT_DOOR,
      door_rr_dummy: EPartFlag.RIGHT | EPartFlag.REAR | EPartFlag.FLAT | EPartFlag.REAR_DOOR,
      door_lf_dummy: EPartFlag.LEFT | EPartFlag.FLAT | EPartFlag.FRONT_DOOR,
      door_lr_dummy: EPartFlag.LEFT | EPartFlag.REAR | EPartFlag.FLAT | EPartFlag.REAR_DOOR,
    };
    const body = { bump_front_dummy: EPartFlag.FRONT, bump_rear_dummy: EPartFlag.REAR, boot_dummy: EPartFlag.REAR, windscreen_dummy: EPartFlag.FRONT | EPartFlag.GLASS };

    expect(VEHICLE_LAYOUTS[EVehicleKind.MONSTER_TRUCK].flags).toEqual({ ...doors, ...body });
    expect(VEHICLE_LAYOUTS[EVehicleKind.TRAILER].flags).toEqual({ ...doors, ...body, exhaust_ok: EPartFlag.REAR });
    expect(VEHICLE_LAYOUTS[EVehicleKind.QUAD].flags).toEqual({
      ...doors,
      body_front_dummy: EPartFlag.FRONT,
      body_rear_dummy: EPartFlag.REAR,
      suspension_rf: EPartFlag.FRONT,
      suspension_lf: EPartFlag.FRONT,
      rear_axle: EPartFlag.REAR,
      handlebars: EPartFlag.FRONT,
    });
  });

  it("should give the kinds that fly and float the sides the game gives them, and keep the doors of those that fly", () => {
    const kept = EPartFlag.KEPT;

    expect(VEHICLE_LAYOUTS[EVehicleKind.HELICOPTER].flags).toEqual({
      door_rf_dummy: EPartFlag.RIGHT | EPartFlag.FRONT_DOOR | kept,
      door_rr_dummy: EPartFlag.RIGHT | EPartFlag.REAR | EPartFlag.REAR_DOOR | kept,
      door_lf_dummy: EPartFlag.LEFT | EPartFlag.FRONT_DOOR | kept,
      door_lr_dummy: EPartFlag.LEFT | EPartFlag.REAR | EPartFlag.REAR_DOOR | kept,
      static_rotor: EPartFlag.GLASS,
      moving_rotor: EPartFlag.GLASS,
      static_rotor2: EPartFlag.RIGHT,
      moving_rotor2: EPartFlag.RIGHT | EPartFlag.GLASS,
      rudder: EPartFlag.REAR,
      elevators: EPartFlag.REAR,
    });
    expect(VEHICLE_LAYOUTS[EVehicleKind.PLANE].flags).toEqual({
      door_rf_dummy: EPartFlag.GLASS | kept,
      door_rr_dummy: EPartFlag.GLASS | kept,
      door_lf_dummy: EPartFlag.GLASS | kept,
      door_lr_dummy: EPartFlag.GLASS | kept,
      static_prop: EPartFlag.FRONT | EPartFlag.GLASS,
      moving_prop: EPartFlag.FRONT | EPartFlag.GLASS,
      static_prop2: EPartFlag.FRONT | EPartFlag.GLASS,
      moving_prop2: EPartFlag.FRONT | EPartFlag.GLASS,
      rudder: EPartFlag.REAR,
      elevator_l: EPartFlag.REAR,
      elevator_r: EPartFlag.REAR,
    });
    expect(VEHICLE_LAYOUTS[EVehicleKind.BOAT].flags).toEqual({
      static_prop: EPartFlag.REAR,
      moving_prop: EPartFlag.REAR | EPartFlag.GLASS,
      static_prop2: EPartFlag.REAR,
      moving_prop2: EPartFlag.REAR | EPartFlag.GLASS,
      windscreen_hi_ok: EPartFlag.GLASS,
    });
    expect(VEHICLE_LAYOUTS[EVehicleKind.TRAIN].flags).toEqual({ door_lf_dummy: EPartFlag.LEFT, door_rf_dummy: EPartFlag.RIGHT });
    expect(VEHICLE_LAYOUTS[EVehicleKind.FAKE_HELICOPTER].flags).toEqual({ toprotor: EPartFlag.GLASS, backrotor: EPartFlag.GLASS });
    expect(VEHICLE_LAYOUTS[EVehicleKind.FAKE_PLANE].flags).toEqual({ propeller: EPartFlag.FRONT | EPartFlag.GLASS });
    expect(VEHICLE_LAYOUTS[EVehicleKind.BIKE].flags).toEqual({});
    expect(VEHICLE_LAYOUTS[EVehicleKind.BMX].flags).toEqual({});
  });

  it("should name the rotors and the propellers that turn", () => {
    expect([...TURNING_FRAMES]).toEqual(["moving_rotor", "moving_rotor2", "moving_prop", "moving_prop2"]);
    expect([...STILL_FRAMES]).toEqual(["static_rotor", "static_rotor2", "static_prop", "static_prop2"]);
  });
});
