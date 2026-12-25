import type { IVector3 } from "@satd/model";
import type { IMatrix } from "@satd/models";

import { BOAT_MARGIN, BOAT_RADIUS_SCALE, CAMERA_POSITION, OBJECT_MARGIN, OBJECT_RADIUS_SCALE, RAISED_SKIN_HEIGHT, RAISED_SKIN_MODEL, SKIN_DISTANCE, SKIN_HEIGHT, VEHICLE_MARGIN } from "../consts/index.ts";
import { EAxis } from "../enums/index.ts";
import { multiplyMatrices, toRotationMatrix, toTranslationMatrix } from "./matrix.helper.ts";



/**
 * @description
 * Give the matrix the client puts a model in the world by: turned about its own origin, then moved to its place.
 * The three rotation values are angles in degrees about x, y and z. The client applies x, then y, then z,
 * each in front of what it already has, so a point of the model goes through z first, then y, then x.
 * An angle of 0 is skipped by the client, which changes nothing.
 * See "Rotation" under "Where the model is put" in docs/models.md.
 *
 * @param place - Where the origin of the model goes
 * @param rotation - The rotation of the preview, in degrees about each axis
 * @returns The matrix that turns the model and puts it in its place
 */
export function toPlacement(place: IVector3, rotation: IVector3): IMatrix {
  const turn = multiplyMatrices(multiplyMatrices(toRotationMatrix(EAxis.Z, rotation.z), toRotationMatrix(EAxis.Y, rotation.y)), toRotationMatrix(EAxis.X, rotation.x));

  return multiplyMatrices(turn, toTranslationMatrix(place));
}

/**
 * @description
 * Find where a skin stands: 2.25 units in front of the camera at a zoom of 1, with its origin, which is near its hips,
 * a little above the camera's height. The client works it out in 32-bit floats, and so does this.
 * See "Where a skin stands" in docs/models.md.
 *
 * @param model - The model number of the skin
 * @param zoom - The zoom of the preview, which multiplies the distance
 * @returns The place of the origin of the skin
 */
export function placeSkin(model: number, zoom: number): IVector3 {
  return { x: CAMERA_POSITION.x, y: Math.fround(Math.fround(zoom) * -SKIN_DISTANCE), z: model === RAISED_SKIN_MODEL ? RAISED_SKIN_HEIGHT : SKIN_HEIGHT };
}

/**
 * @description
 * Find where a vehicle stands: one unit further than the width of its collision sphere at a zoom of 1.
 * A boat stands five and a half units and two and a half times its radius away, and the zoom is not used for it.
 * The center of the sphere plays no part.
 * See "Where a vehicle stands" in docs/models.md.
 *
 * @param radius - The radius of the collision sphere of the vehicle, as the game has it once the vehicle is made
 * @param zoom - The zoom of the preview
 * @param isBoat - Whether the vehicle is a boat
 * @returns The place of the origin of the vehicle
 */
export function placeVehicle(radius: number, zoom: number, isBoat: boolean): IVector3 {
  const reach = Math.fround(radius);
  const distance = isBoat
    ? Math.fround(-BOAT_MARGIN - Math.fround(reach * BOAT_RADIUS_SCALE))
    : Math.fround(Math.fround(-VEHICLE_MARGIN - Math.fround(reach + reach)) * Math.fround(zoom));

  return { x: CAMERA_POSITION.x, y: distance, z: CAMERA_POSITION.z };
}

/**
 * @description
 * Find where an object stands: a tenth of a unit and two and a quarter times the radius of its collision sphere away
 * at a zoom of 1, moved sideways and down so that the center of the sphere lies on the camera's axis.
 * The y of the center is not taken out, and the zoom multiplies the distance alone.
 * See "Where an object stands" in docs/models.md.
 *
 * @param center - The center of the collision sphere of the object
 * @param radius - The radius of the sphere, which is 0 for an object with no collision data
 * @param zoom - The zoom of the preview
 * @returns The place of the origin of the object
 */
export function placeObject(center: IVector3, radius: number, zoom: number): IVector3 {
  return {
    x: Math.fround(CAMERA_POSITION.x - center.x),
    y: Math.fround(Math.fround(-Math.fround(OBJECT_MARGIN) - Math.fround(Math.fround(radius) * OBJECT_RADIUS_SCALE)) * Math.fround(zoom)),
    z: Math.fround(CAMERA_POSITION.z - center.z),
  };
}
