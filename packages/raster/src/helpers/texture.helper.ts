import type { ISpriteName } from "@satd/layout";



/**
 * @description
 * Give the key the texture of a sprite is handed in under: its library, a colon and its texture, as the sprite's
 * text writes them. The game finds a library and a texture without regard to case, so whoever hands the textures in
 * puts one under each way of writing its name that the TextDraws of the screen use.
 *
 * @param name - The texture a sprite names
 * @returns The key of that name
 */
export function toSpriteKey(name: ISpriteName): string {
  return `${name.library}:${name.texture}`;
}
