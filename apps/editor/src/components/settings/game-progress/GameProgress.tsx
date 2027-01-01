import type { JSX } from "react";

import type { IGameProgressProps } from "../../../core/types/props/game-progress.props.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * How far the reading of a game folder is: a bar that fills as the files are read, the file being read,
 * and how many were read of how many. Before the first file is known it says the folder is being looked through,
 * and once the last is read that the files are being kept.
 *
 * @param props - The game progress props
 * @returns The rendered progress
 */
function GameProgress(props: IGameProgressProps): JSX.Element {
  const { done, total, path } = props.progress;
  const share = total === 0 ? 0 : done / total;
  const label = total === 0 ? t("settings.lookingThroughTheFolder") : path === null ? t("settings.keepingTheFilesInThisBrowser") : t("common.readingName", { name: path });

  return (
    <div data-slot="game-progress" className="flex flex-col gap-1.5 py-1.5">
      <div
        role="progressbar"
        aria-label={t("settings.readingTheGamesFiles")}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={label}
        className="h-1 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-muted-foreground transition-[width] duration-150 motion-reduce:transition-none" style={{ width: `${share * 100}%` }} />
      </div>

      <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
        <span className="truncate">{label}</span>
        {total > 0 && <span className="shrink-0 tabular-nums">{t("common.countOfAll", { count: done, all: total })}</span>}
      </div>
    </div>
  );
}

export default GameProgress;
