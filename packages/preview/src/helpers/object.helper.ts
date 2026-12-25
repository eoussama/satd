import type { TNullable } from "@eoussama/core";
import type { IPreview, IVector3 } from "@satd/model";
import type { IAtomic, IClump, IGeometry, IMatrix, TModelDefinition } from "@satd/models";

import type { IPreviewIssue, IPreviewSource, IPreviewSubject, ISceneParts } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EAtomicFlag, ECollisionFormat, EModelKind, parseCollisionFile } from "@satd/models";

import { CAMERA_POSITION, CLUMP_RADIUS, MAX_CUSTOM_COLLISION_SIZE, PLACEHOLDER_MODEL, PLACEHOLDER_TURN, WEAPON_RADIUS } from "../consts/index.ts";
import { EPreviewProblem } from "../enums/index.ts";
import { toFrameKey, toFrameMatrices } from "./frame.helper.ts";
import { multiplyMatrices } from "./matrix.helper.ts";
import { listMissingTextures, toScenePart } from "./part.helper.ts";
import { placeObject, toPlacement } from "./place.helper.ts";



/**
 * @description
 * How the name of the frame of the damaged version of an object ends
 */
const DAMAGED_SUFFIX = "_dam";

/**
 * @description
 * The name of the frame of the atomic the game hides in a weapon: the flash of its muzzle
 */
const GUNFLASH_FRAME = "gunflash";

/**
 * @description
 * The collision sphere a preview is framed by: where its center is, and how large it is
 */
interface ISphere {

  /**
   * @description
   * The center of the sphere
   */
  readonly center: IVector3;

  /**
   * @description
   * The radius of the sphere
   */
  readonly radius: number;
}

/**
 * @description
 * The sphere of a model with no collision data: nothing, around the origin
 */
const NO_SPHERE: ISphere = { center: { x: 0, y: 0, z: 0 }, radius: 0 };

/**
 * @description
 * Read the collision sphere a custom object carries in its model file, which the client takes only when it is
 * written in the form the game's own files have and is no longer than the client has room for
 *
 * @param clump - The model file of the object
 * @returns The sphere, or null when the file carries none the client takes
 */
function readCustomSphere(clump: IClump): TNullable<ISphere> {
  const { customCollision } = clump;

  if (isNil(customCollision) || customCollision.length > MAX_CUSTOM_COLLISION_SIZE) {
    return null;
  }

  const [, models] = parseCollisionFile(customCollision);
  const bounds = models?.[0];

  return isDefined(bounds) && bounds.format === ECollisionFormat.COL3 ? bounds : null;
}

/**
 * @description
 * Find the collision sphere the camera goes by for an object. All weapons share one of 0.25 around the origin,
 * and all clumps that cannot be animated one of 2. Any other object has the one of its collision model,
 * and none at all when it has no collision data. A custom object is made as a copy of the model it is based on,
 * with the collision model of that one, which the one in its own file then replaces if the client takes it.
 * See "Collision bounds" in docs/models.md.
 *
 * @param definition - The definition of the object
 * @param source - What was read for it
 * @returns The sphere
 */
function findSphere(definition: TModelDefinition, source: IPreviewSource): ISphere {
  if (definition.kind === EModelKind.WEAPON) {
    return { ...NO_SPHERE, radius: WEAPON_RADIUS };
  }

  if (definition.kind === EModelKind.CLUMP) {
    return { ...NO_SPHERE, radius: CLUMP_RADIUS };
  }

  return (definition.id < 0 ? readCustomSphere(source.clump) : null) ?? source.bounds ?? NO_SPHERE;
}

/**
 * @description
 * Choose the atomics the client draws of a clump it draws whole: each one that is flagged as rendered,
 * in the order of the file, each placed by its frame and the frames above it. The root keeps the matrix
 * its file gives it, and the client's move and turns go in front of that matrix.
 * In a weapon the atomic on the frame named gunflash is hidden.
 *
 * @param clump - The clump
 * @param placement - The client's turns and move
 * @param isWeapon - Whether the clump is a weapon
 * @returns Each atomic that is drawn with where it stands in the world
 */
function listClumpAtomics(clump: IClump, placement: IMatrix, isWeapon: boolean): ReadonlyArray<readonly [IAtomic, IMatrix]> {
  const { frames, atomics } = clump;
  const matrices = toFrameMatrices(frames.map(frame => isNil(frame.parent) ? multiplyMatrices(placement, frame.matrix) : frame.matrix), frames.map(frame => frame.parent));

  return atomics
    .filter(atomic => (atomic.flags & EAtomicFlag.RENDER) !== 0 && !(isWeapon && toFrameKey(frames[atomic.frame]?.name ?? "") === GUNFLASH_FRAME))
    .map(atomic => [atomic, matrices[atomic.frame] ?? placement]);
}

/**
 * @description
 * Choose the atomic the game makes an object of: the first in the file whose frame's name does not end in _dam,
 * which marks the damaged version. The game takes the atomic off its frame, so whatever its file gave that frame
 * is gone, and the object stands by the client's turns and move alone.
 *
 * @param clump - The model file of the object
 * @param placement - The client's turns and move
 * @returns The atomic with where it stands in the world, or nothing when the file has no whole version
 */
function listObjectAtomics(clump: IClump, placement: IMatrix): ReadonlyArray<readonly [IAtomic, IMatrix]> {
  const whole = clump.atomics.find(atomic => !(clump.frames[atomic.frame]?.name ?? "").endsWith(DAMAGED_SUFFIX));

  return isDefined(whole) ? [[whole, placement]] : [];
}

/**
 * @description
 * Build what the client draws for an object: where it stands, and which atomics of its file are drawn.
 * An object is one atomic, without the frame its file gave it. A weapon and any other clump is drawn whole.
 * It is placed by its collision sphere, turned by the rotation of the preview about its own origin,
 * and the placeholder is turned half a turn about z in the place of that rotation.
 * A weapon is drawn only while it stands nearer to the camera than its draw distance.
 * An object whose file holds a damaged version is drawn whole, also when its definition lacks the flag
 * the game needs to load such a file.
 * See "An object" and "Where an object stands" in docs/models.md.
 *
 * @param subject - What the client draws: an object, with its definition
 * @param preview - What the preview shows
 * @param source - What was read for the object
 * @returns The atomics that are drawn, with what kept them from being what the client draws
 */
export function buildObjectParts(subject: IPreviewSubject, preview: IPreview, source: IPreviewSource): ISceneParts {
  const { definition, model } = subject;

  if (isNil(definition)) {
    return { parts: [], issues: [] };
  }

  const { clump, dictionaries } = source;
  const sphere = findSphere(definition, source);
  const place = placeObject(sphere.center, sphere.radius, preview.zoom);
  const placement = toPlacement(place, model === PLACEHOLDER_MODEL ? { x: 0, y: 0, z: PLACEHOLDER_TURN } : preview.rotation);
  const isWeapon = definition.kind === EModelKind.WEAPON;
  const distance = Math.hypot(place.x - CAMERA_POSITION.x, place.y - CAMERA_POSITION.y, place.z - CAMERA_POSITION.z);

  if (isWeapon && !(distance < definition.drawDistance)) {
    return { parts: [], issues: [] };
  }

  const isWhole = isWeapon || definition.kind === EModelKind.CLUMP || definition.kind === EModelKind.ANIMATED_CLUMP;
  const atomics = isWhole ? listClumpAtomics(clump, placement, isWeapon) : listObjectAtomics(clump, placement);
  const drawn = atomics.flatMap(([atomic, matrix]): ReadonlyArray<readonly [IGeometry, IMatrix]> => {
    const geometry = clump.geometries[atomic.geometry];

    return isDefined(geometry) ? [[geometry, matrix]] : [];
  });
  const unplaced: ReadonlyArray<IPreviewIssue> = drawn.length < atomics.length || atomics.length === 0
    ? [{ problem: EPreviewProblem.MISSING_PART, subject: definition.modelName }]
    : [];

  return {
    parts: drawn.map(([geometry, matrix]) => toScenePart(geometry, matrix, dictionaries)),
    issues: [...unplaced, ...listMissingTextures(drawn.map(([geometry]) => geometry), dictionaries)],
  };
}
