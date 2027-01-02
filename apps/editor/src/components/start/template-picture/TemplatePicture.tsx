import type { JSX } from "react";

import type { ITemplatePictureProps } from "../../../core/types/props/template-picture.props.type.ts";

import { useState } from "react";
import { getBackdrop } from "../../../core/background/backdrop.helper.ts";
import { DEFAULT_BACKGROUND } from "../../../core/consts/background.const.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { getTemplatePicture } from "../../../core/start/picture.helper.ts";
import TemplateDrawing from "../template-drawing/TemplateDrawing.tsx";



/**
 * @description
 * What a template looks like in the game, over the picture of San Andreas it looks well over. The pictures of the templates come with the editor
 * (public/templates/README.md). One that cannot be had, as with no network before it was seen once, is drawn by the editor in its place.
 *
 * @param props - The template picture props
 * @returns The rendered picture
 */
function TemplatePicture(props: ITemplatePictureProps): JSX.Element {
  const { template, color, label = "", isLarge = false } = props;
  const [isMissing, setIsMissing] = useState(false);

  return (
    <span className="block aspect-video w-full bg-screen bg-cover bg-center forced-color-adjust-none" style={getBackdrop({ ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene: template.scene }, isLarge)}>
      {isMissing
        ? <TemplateDrawing {...props} />
        : <img src={getTemplatePicture(template, color)} alt={label} width="1280" height="720" loading="lazy" draggable={false} className="block size-full" onError={() => setIsMissing(true)} />}
    </span>
  );
}

export default TemplatePicture;
