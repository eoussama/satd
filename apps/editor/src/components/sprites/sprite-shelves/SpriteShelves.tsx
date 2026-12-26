import type { JSX } from "react";

import type { ISpritePickerProps } from "../../../core/types/props/sprite-picker.props.type.ts";

import { useSpriteShelves } from "../../../hooks/sprite-shelves.hook.ts";
import SpriteBrowser from "../sprite-browser/SpriteBrowser.tsx";



/**
 * @description
 * What the sprite picker opens: every sprite library there is to pick from, those of the user's game and of the project's custom models,
 * in the sprite browser. It is loaded with that, once the picker is first opened.
 *
 * @param props - The sprite picker props
 * @returns The rendered browser
 */
function SpriteShelves(props: ISpritePickerProps): JSX.Element {
  const { text, onPick } = props;

  return <SpriteBrowser shelves={useSpriteShelves()} text={text} onPick={onPick} />;
}

export default SpriteShelves;
