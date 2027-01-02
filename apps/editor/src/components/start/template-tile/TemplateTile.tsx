import type { JSX } from "react";

import type { ITemplateTileProps } from "../../../core/types/props/template-tile.props.type.ts";

import { TEMPLATE_WORDS } from "../../../core/consts/template.const.ts";
import TemplatePicture from "../template-picture/TemplatePicture.tsx";



/**
 * @description
 * A template of the start page: a small picture of its screen, its name and what is in it. A click shows it before a project begins with it.
 *
 * @param props - The template tile props
 * @returns The rendered button
 */
function TemplateTile(props: ITemplateTileProps): JSX.Element {
  const { template, onPick } = props;
  const words = TEMPLATE_WORDS[template.id];

  return (
    <button
      type="button"
      tabIndex={0}
      data-slot="template-tile"
      className="flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-lg border bg-panel text-start transition-colors focus-frame hover:border-muted-foreground"
      onClick={onPick}
    >
      <TemplatePicture template={template} color={template.colors[0]} />

      <span className="flex min-w-0 flex-col px-3 py-2">
        <span className="truncate text-sm font-medium">{words?.title}</span>
        <span className="line-clamp-2 text-xs text-pretty text-muted-foreground">{words?.note}</span>
      </span>
    </button>
  );
}

export default TemplateTile;
