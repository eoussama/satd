import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TGamePartState } from "../../../core/enums/game-part-state.enum.ts";
import type { IGamePartProps } from "../../../core/types/props/game-part.props.type.ts";

import { CircleAlert, CircleCheck, CircleDashed, CircleMinus } from "lucide-react";
import { GAME_PART_TITLES } from "../../../core/consts/game-part.const.ts";
import { EGamePartState } from "../../../core/enums/game-part-state.enum.ts";
import { describeGamePart, findPartProblems, getGamePartState } from "../../../core/game/part.helper.ts";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * What a row is marked with for each state of what it tells of: its icon, and the color of the icon and of the word beside it
 */
const MARKS: Readonly<Record<TGamePartState, readonly [icon: LucideIcon, tone: string]>> = {
  [EGamePartState.FOUND]: [CircleCheck, "text-foreground"],
  [EGamePartState.PARTIAL]: [CircleDashed, "text-foreground"],
  [EGamePartState.MISSING]: [CircleMinus, "text-muted-foreground"],
  [EGamePartState.BROKEN]: [CircleAlert, "text-destructive"],
};

/**
 * @description
 * A row of what was found of the game: one thing the editor reads of a game folder, where the game keeps it,
 * and how much of it the folder has. Under it, in the words of the game package, are what is missing
 * with what the editor does without it, and what is wrong or odd with the files that were found.
 *
 * @param props - The game part props
 * @returns The rendered row
 */
function GamePart(props: IGamePartProps): JSX.Element {
  const { part, game } = props;
  const [title, where] = GAME_PART_TITLES[part.part];
  const state = getGamePartState(part, game);
  const [Icon, tone] = MARKS[state];
  const problems = findPartProblems(part.part, game.problems);

  return (
    <li data-slot="game-part" data-state={state} className="flex flex-col gap-1 py-1.5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2">
        <Icon aria-hidden className={cn("size-3.5", tone)} />

        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0">{title}</span>
          <span className="truncate text-xs text-muted-foreground">{where}</span>
        </div>

        <span className={cn("text-xs tabular-nums", tone)}>{describeGamePart(part, game)}</span>
      </div>

      {part.message !== null && <p className="pl-5.5 text-xs text-pretty text-muted-foreground">{part.message}</p>}

      {problems.map(problem => (
        <p key={problem.message} className={cn("pl-5.5 text-xs text-pretty", state === EGamePartState.BROKEN ? "text-destructive" : "text-warning")}>{problem.message}</p>
      ))}
    </li>
  );
}

export default GamePart;
