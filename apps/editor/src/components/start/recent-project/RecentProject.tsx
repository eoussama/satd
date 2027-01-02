import type { JSX } from "react";

import type { IRecentProjectProps } from "../../../core/types/props/recent-project.props.type.ts";

import { t } from "@satd/language";
import { getBackdrop } from "../../../core/background/backdrop.helper.ts";
import { switchProject } from "../../../core/project/manage.helper.ts";
import { formatAge } from "../../../core/project/time.helper.ts";
import { useScreenPicture } from "../../../hooks/document-picture.hook.ts";
import { useKeptProject } from "../../../hooks/kept-project.hook.ts";



/**
 * @description
 * A project of the start page that the browser keeps: a small picture of its screen, its name, and how long ago it was edited or that it is open.
 * A click opens it, or goes to the tab it has.
 *
 * @param props - The recent project props
 * @returns The rendered button
 */
function RecentProject(props: IRecentProjectProps): JSX.Element {
  const { project, isOpen, now } = props;
  const [ref, kept] = useKeptProject<HTMLButtonElement>(project);
  const canvasRef = useScreenPicture(kept?.document ?? null);

  return (
    <button
      ref={ref}
      type="button"
      tabIndex={0}
      data-slot="recent-project"
      title={project.name}
      className="flex min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-lg border bg-panel text-start transition-colors focus-frame hover:border-muted-foreground"
      onClick={() => void switchProject(project.id)}
    >
      <span className="aspect-video w-26 shrink-0 bg-screen bg-cover bg-center forced-color-adjust-none" style={kept === null ? undefined : getBackdrop(kept.editor.background)}>
        <canvas ref={canvasRef} aria-hidden="true" className="block size-full" />
      </span>

      <span className="flex min-w-0 flex-col pe-3">
        <span dir="auto" className="truncate text-sm font-medium">{project.name}</span>
        <span className="truncate text-xs text-muted-foreground tabular-nums">{isOpen ? t("start.openNow") : formatAge(project.updatedAt, now)}</span>
      </span>
    </button>
  );
}

export default RecentProject;
