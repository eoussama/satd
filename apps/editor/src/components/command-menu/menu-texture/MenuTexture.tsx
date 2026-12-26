import type { JSX } from "react";

import type { IMenuTextureProps } from "../../../core/types/props/menu-texture.props.type.ts";

import { useThumbnail } from "../../../hooks/thumbnail.hook.ts";



/**
 * @description
 * The small picture of a texture of a sprite library in a row of the command menu, over the squares that show where it is see-through.
 * A texture the game has no picture for leaves its place empty.
 *
 * @param props - The menu texture props
 * @returns The rendered picture
 */
function MenuTexture(props: IMenuTextureProps): JSX.Element {
  const { library, texture } = props;
  const [ref, missing] = useThumbnail(library, texture);

  return (
    <span data-slot="menu-texture" className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-checker">
      {!missing && <canvas ref={ref} aria-hidden width={1} height={1} className="max-h-full max-w-full object-contain" />}
    </span>
  );
}

export default MenuTexture;
