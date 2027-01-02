import type { JSX } from "react";

import type { ITemplateTileProps } from "../../../core/types/props/template-tile.props.type.ts";

import { readTemplate } from "@satd/template";
import { useMemo } from "react";
import { getBackdrop } from "../../../core/background/backdrop.helper.ts";
import { DEFAULT_BACKGROUND } from "../../../core/consts/background.const.ts";
import { TEMPLATE_WORDS } from "../../../core/consts/template.const.ts";
import { EBackground } from "../../../core/enums/background.enum.ts";
import { useScreenPicture } from "../../../hooks/screen-picture.hook.ts";



/**
 * @description
 * A template of the start page: a small picture of its screen, its name and what is in it. A click shows it before a project begins with it.
 *
 * @param props - The template tile props
 * @returns The rendered button
 */
function TemplateTile(props: ITemplateTileProps): JSX.Element {
  const { template, onPick } = props;
  const document = useMemo(() => readTemplate(template), [template]);
  const canvasRef = useScreenPicture(document);
  const words = TEMPLATE_WORDS[template.id];

  return (
    <button
      type="button"
      data-slot="template-tile"
      className="flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-lg border bg-panel text-start transition-colors focus-frame hover:border-muted-foreground"
      onClick={onPick}
    >
      <span className="aspect-video w-full bg-screen bg-cover bg-center forced-color-adjust-none" style={getBackdrop({ ...DEFAULT_BACKGROUND, kind: EBackground.PICTURE, scene: template.scene })}>
        <canvas ref={canvasRef} aria-hidden="true" className="block size-full" />
      </span>

      <span className="flex min-w-0 flex-col px-3 py-2">
        <span className="truncate text-sm font-medium">{words?.title}</span>
        <span className="truncate text-xs text-muted-foreground">{words?.note}</span>
      </span>
    </button>
  );
}

export default TemplateTile;
