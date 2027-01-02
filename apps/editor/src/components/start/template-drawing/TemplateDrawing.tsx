import type { JSX } from "react";

import type { ITemplatePictureProps } from "../../../core/types/props/template-picture.props.type.ts";

import { readTemplate } from "@satd/template";
import { useMemo } from "react";
import { useScreenPicture } from "../../../hooks/document-picture.hook.ts";



/**
 * @description
 * A template as the editor draws it by itself, where there is no picture of it
 *
 * @param props - The template picture props
 * @returns The rendered drawing
 */
function TemplateDrawing(props: ITemplatePictureProps): JSX.Element {
  const { template, color, label } = props;
  const document = useMemo(() => readTemplate(template, color), [template, color]);
  const canvasRef = useScreenPicture(document);

  return <canvas ref={canvasRef} role={label === undefined ? undefined : "img"} aria-label={label} aria-hidden={label === undefined || undefined} className="block size-full" />;
}

export default TemplateDrawing;
