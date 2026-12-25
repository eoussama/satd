import type { TGameReply, TGameRequest } from "../types/game-channel.type.ts";
import type { IGameService } from "../types/game.type.ts";

import { toError, tryCatch } from "@eoussama/core";
import { EGameCall } from "../enums/game-call.enum.ts";



/**
 * @description
 * Have a service answer the requests of the page, on the worker's side of the channel between the two.
 * Each request is handed to the service, and what the service gives is sent back under the number of the request.
 * A reading says how far it is as it goes. A request that fails is answered with why, and the worker goes on.
 *
 * The requests are answered one after another, in the order they arrive. The service builds each answer on what it has read so far:
 * two answers built at once would each leave out what the other read, and a texture that was still being read as the user
 * handed over another folder would bring the files of the old one back.
 *
 * @param service - The service that reads the game
 * @param reply - Sends a message back to the page
 * @returns Takes a request of the page, and settles once it is answered
 */
export function serveGame(service: IGameService, reply: (message: TGameReply) => void): (request: TGameRequest) => Promise<void> {
  let answered: Promise<void> = Promise.resolve();

  /**
   * @description
   * Hand a request to the service
   *
   * @param request - The request
   * @returns A promise that settles with what the service gives for it
   */
  const answer = async (request: TGameRequest): Promise<unknown> => {
    switch (request.call) {
      case EGameCall.READ:
        return service.read(request.files, request.reading, progress => reply({ id: request.id, progress }));

      case EGameCall.ATTACH:
        return service.attach(request.files);

      case EGameCall.RESTORE:
        return service.restore();

      case EGameCall.FORGET:
        return service.forget();

      case EGameCall.TEXTURES:
        return service.textures(request.needs);

      case EGameCall.PREVIEW:
        return service.preview(request.command);

      case EGameCall.PORTRAIT:
        return service.portrait(request.command, request.size);

      case EGameCall.KEEP:
        return service.keep(request.models, request.libraries);

      case EGameCall.UNUSED:
        return service.unused(request.models, request.libraries);

      case EGameCall.DROP:
        return service.drop(request.paths);

      case EGameCall.CUSTOMS:
        return service.customs(request.entries);

      case EGameCall.TAKE_CUSTOM:
        return service.takeCustom(request.custom, request.shape, request.textures);

      case EGameCall.NAMES:
        return service.names();

      case EGameCall.LIBRARY:
        return service.library(request.library);

      case EGameCall.THUMBNAIL:
        return service.thumbnail(request.library, request.texture, request.size);
    }
  };

  return async (request: TGameRequest): Promise<void> => {
    answered = answered.then(async () => {
      const [error, result] = await tryCatch<Error, unknown>(async () => answer(request));

      reply(error === null ? { id: request.id, result } : { id: request.id, failure: toError(error).message });
    });

    return answered;
  };
}
