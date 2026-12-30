import type { JSX } from "react";

import type { ISpritePickerProps } from "../../../core/types/props/sprite-picker.props.type.ts";

import { useSpriteShelves } from "../../../hooks/sprite-shelves.hook.ts";
import SpriteBrowser from "../sprite-browser/SpriteBrowser.tsx";
import SpriteNames from "../sprite-names/SpriteNames.tsx";



/**
 * @description
 * What the sprite picker opens: every sprite library there is to pick from, those of the user's game and of the project's custom models,
 * in the sprite browser. While there is none, as before the user's game is known, it is the names of the textures every player has.
 * It is loaded with that, once a picker is first opened.
 *
 * @param props - The sprite picker props
 * @returns The rendered browser
 */
function SpriteShelves(props: ISpritePickerProps): JSX.Element {
  const { text, ahead, onPick, onHold } = props;
  const shelves = useSpriteShelves();

  return shelves.length === 0
    ? <SpriteNames text={text} ahead={ahead} onPick={onPick} onHold={onHold} />
    : <SpriteBrowser shelves={shelves} text={text} ahead={ahead} onPick={onPick} onHold={onHold} />;
}

export default SpriteShelves;
