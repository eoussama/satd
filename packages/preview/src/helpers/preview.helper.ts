import type { TNullable } from "@eoussama/core";
import type { IPreviewCommand } from "@satd/layout";
import type { IPicture } from "@satd/raster";

import type { IGameState, IPreviewSource, IPreviewSubject, IRenderedPreview } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { DEFAULT_GAME_STATE } from "../consts/index.ts";
import { EPreviewKind } from "../enums/index.ts";
import { renderScene } from "./render.helper.ts";
import { buildScene } from "./scene.helper.ts";



/**
 * @description
 * Render the model preview a command of a display list paints: the picture of 256 by 256 the client makes
 * for the TextDraw, cleared to its background color, with the model as the client's preview camera sees it.
 * The picture goes under the name the painting of a display list asks for it by, the id of the TextDraw.
 * A model number the client never renders has no picture: its TextDraw stays in the text path.
 * A model whose files are not there has the background color alone.
 * See docs/rendering/previews.md.
 *
 * @param command - The command, which holds what the preview shows and its background color
 * @param subject - What the client draws for the model number of the preview, from resolvePreview
 * @param source - What was read for the model, or null when its files were not found
 * @param state - What the preview takes from the state of the game. The client's light alone if not given.
 * @returns The picture with its name, and what kept it from being what the client renders
 */
export function renderPreview(command: IPreviewCommand, subject: IPreviewSubject, source: TNullable<IPreviewSource>, state: IGameState = DEFAULT_GAME_STATE): IRenderedPreview {
  const scene = buildScene(subject, command.preview, source, state);

  return {
    name: command.textdrawId,
    picture: subject.kind === EPreviewKind.NONE ? null : renderScene(scene, command.backgroundColor),
    issues: scene.issues,
  };
}

/**
 * @description
 * Put the renders of the model previews of a screen together as the painting of a display list takes them:
 * each picture under the id of its TextDraw. A preview with no picture is left out, and what needs it is then
 * skipped and reported by the painting.
 *
 * @param previews - The renders
 * @returns The pictures by name, which is what the textures of a painting hold as the renders of model previews
 */
export function collectPreviews(previews: ReadonlyArray<IRenderedPreview>): ReadonlyMap<string, IPicture> {
  return new Map(previews.flatMap(({ name, picture }) => isDefined(picture) ? [[name, picture] as const] : []));
}
