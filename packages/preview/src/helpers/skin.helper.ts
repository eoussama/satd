import type { IPreview } from "@satd/model";

import type { IPreviewIssue, IPreviewSource, IPreviewSubject, IScenePart, ISceneParts } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EAtomicFlag } from "@satd/models";

import { IDENTITY_MATRIX, SKIN_LIMIT_SQUARED } from "../consts/index.ts";
import { EPreviewProblem } from "../enums/index.ts";
import { toFrameMatrices } from "./frame.helper.ts";
import { multiplyMatrices } from "./matrix.helper.ts";
import { listMissingTextures, toScenePart } from "./part.helper.ts";
import { placeSkin, toPlacement } from "./place.helper.ts";
import { poseSkin } from "./pose.helper.ts";



/**
 * @description
 * Build what the client draws for a skin: a ped in one instant of the idle animation of its animation group,
 * 100 seconds on. The game keeps the place of the ped in the root of its clump, so the matrix the file gives
 * that frame is not used: the root is where the client puts the skin, turned by the rotation of the preview.
 * The vertices of an atomic with a skin are moved by its bones, and an atomic without one is placed by its frames.
 * A skin is not drawn at all from 84.9 units on, which is a zoom of 37.7.
 * Without the animation there is no pose to put a skin in: it is then drawn as its vertices stand in its file,
 * which the game never shows, and that is said.
 * See "A skin" and "Where a skin stands" in docs/models.md.
 *
 * @param subject - What the client draws: a skin
 * @param preview - What the preview shows
 * @param source - What was read for the skin
 * @returns The atomics that are drawn, with what kept them from being what the client draws
 */
export function buildSkinParts(subject: IPreviewSubject, preview: IPreview, source: IPreviewSource): ISceneParts {
  const { clump, dictionaries, animation } = source;
  const place = placeSkin(subject.model, preview.zoom);

  if (place.y * place.y >= SKIN_LIMIT_SQUARED) {
    return { parts: [], issues: [] };
  }

  const placement = toPlacement(place, preview.rotation);
  const frames = toFrameMatrices(clump.frames.map(frame => isNil(frame.parent) ? IDENTITY_MATRIX : frame.matrix), clump.frames.map(frame => frame.parent));
  const rendered = clump.atomics.filter(atomic => (atomic.flags & EAtomicFlag.RENDER) !== 0);
  const parts = rendered.flatMap((atomic): ReadonlyArray<IScenePart> => {
    const geometry = clump.geometries[atomic.geometry];

    if (isNil(geometry)) {
      return [];
    }

    if (isNil(geometry.skin)) {
      return [toScenePart(geometry, multiplyMatrices(frames[atomic.frame] ?? IDENTITY_MATRIX, placement), dictionaries)];
    }

    const posed = isDefined(animation) ? poseSkin(clump, geometry, animation) : null;

    return [{ ...toScenePart(geometry, placement, dictionaries), positions: posed?.positions ?? geometry.positions, normals: posed?.normals ?? geometry.normals }];
  });
  const hasSkin = parts.some(part => isDefined(part.geometry.skin));
  const issues: ReadonlyArray<IPreviewIssue> = [
    ...(parts.length < rendered.length || rendered.length === 0 ? [{ problem: EPreviewProblem.MISSING_PART, subject: subject.definition?.modelName ?? "" }] : []),
    ...(hasSkin && isNil(animation) ? [{ problem: EPreviewProblem.MISSING_ANIMATION, subject: "" }] : []),
  ];

  return { parts, issues: [...issues, ...listMissingTextures(parts.map(part => part.geometry), dictionaries)] };
}
