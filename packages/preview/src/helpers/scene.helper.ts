import type { TNullable } from "@eoussama/core";
import type { IPreview } from "@satd/model";

import type { IGameState, ILights, IPreviewSource, IPreviewSubject, IScene, ISceneParts } from "../types/index.ts";

import { isNil } from "@eoussama/core";

import { CLIENT_LIGHT, DEFAULT_GAME_STATE, ENTITY_ALPHA_REFERENCE, OBJECT_ALPHA_REFERENCE } from "../consts/index.ts";
import { EPreviewKind, EPreviewProblem } from "../enums/index.ts";
import { buildObjectParts } from "./object.helper.ts";
import { buildSkinParts } from "./skin.helper.ts";
import { buildVehicleParts } from "./vehicle.helper.ts";



/**
 * @description
 * Build what the client draws for a preview, by the rules of the kind of its model: which atomics of the model file
 * are drawn, where and in which order, with what light and how the graphics card is set.
 * The client's white ambient light adds to the game's own. The game switches its sun on for a skin and for a vehicle,
 * and an object is drawn with the sun as the game left it, which is taken to be off.
 * The alpha test drops what is not above 0 for an object, and what is not above 1 for a vehicle and for a skin.
 * No face is culled. The game sets that for a vehicle. For an object the client hands Direct3D a cull mode
 * it does not have, which is read as none, and a skin is drawn with the mode that was left, which is none
 * when its preview is the first the client makes in a frame.
 * A number the client never renders, and a model whose definition or whose model file is not there, give nothing
 * to draw, and that is said.
 * See "What the client builds" and "How it is drawn" in docs/models.md.
 *
 * @param subject - What the client draws for the model number of the preview
 * @param preview - What the preview shows: the rotation, the zoom and the two colors of a vehicle
 * @param source - What was read for the model, or null when its files were not found
 * @param state - What the preview takes from the state of the game. The client's light alone if not given.
 * @returns What is drawn
 */
export function buildScene(subject: IPreviewSubject, preview: IPreview, source: TNullable<IPreviewSource>, state: IGameState = DEFAULT_GAME_STATE): IScene {
  const isEntity = subject.kind !== EPreviewKind.OBJECT;
  const lights: ILights = {
    ambient: { red: CLIENT_LIGHT.red + state.ambient.red, green: CLIENT_LIGHT.green + state.ambient.green, blue: CLIENT_LIGHT.blue + state.ambient.blue },
    sun: isEntity ? state.sun : null,
  };
  const build = (): ISceneParts => {
    if (subject.kind === EPreviewKind.NONE) {
      return { parts: [], issues: [{ problem: EPreviewProblem.NOT_RENDERED, subject: String(subject.model) }] };
    }

    if (isNil(subject.definition) || isNil(source)) {
      return { parts: [], issues: [{ problem: EPreviewProblem.MISSING_MODEL, subject: subject.definition?.modelName ?? String(subject.model) }] };
    }

    switch (subject.kind) {
      case EPreviewKind.SKIN:
        return buildSkinParts(subject, preview, source);

      case EPreviewKind.VEHICLE:
        return buildVehicleParts(subject, preview, source, state);

      case EPreviewKind.OBJECT:
        return buildObjectParts(subject, preview, source);
    }
  };

  return { ...build(), lights, alphaReference: isEntity ? ENTITY_ALPHA_REFERENCE : OBJECT_ALPHA_REFERENCE, cullsBackFaces: false };
}
