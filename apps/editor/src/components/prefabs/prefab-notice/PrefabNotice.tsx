import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { runCommand } from "../../../core/commands/command.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { listNewer } from "../../../core/prefab/follow.helper.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { joinNames } from "../../../core/utils/names.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { readSettledDocument, subscribeToStores } from "../../../state/stores.helper.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * How many prefabs are called by their names. More than that are counted.
 */
const NAMED = 3;

/**
 * @description
 * Tell which prefabs the project that is on is behind of, as a text that is the same for as long as they are
 *
 * @returns The name and the version of each, as JSON
 */
function readNewer(): string {
  return JSON.stringify(listNewer(readSettledDocument().history.present.state).map(({ document, id, version }) => [document.name, id, version]));
}

/**
 * @description
 * What the stage says of a project that has copies of prefabs that were changed since, as one that was opened later or in which following them was undone:
 * which those are, with one button that brings every copy up to date as one step. Nothing changes until it is pressed.
 * Sent away, it is back once one of them is changed again, or the project is opened anew.
 *
 * @returns The rendered notice, or null when every copy is as its prefab
 */
function PrefabNotice(): TNullable<JSX.Element> {
  const id = useProjectStore(state => state.id);
  const isAway = useProjectStore(state => state.away !== null);
  const newer = useSyncExternalStore(subscribeToStores, readNewer);
  const [dismissed, setDismissed] = useState<ReadonlyArray<string>>([]);
  const names = (JSON.parse(newer) as ReadonlyArray<readonly [name: string]>).map(([name]) => name);
  const key = `${id} ${newer}`;

  if (names.length === 0 || isAway || dismissed.includes(key)) {
    return null;
  }

  const subject = names.length > NAMED ? `${names.length} prefabs` : joinNames(names);

  return (
    <div data-slot="prefab-notice" role="note" aria-label="Newer prefabs" className="pointer-events-auto flex max-w-full items-center gap-2 rounded-md border border-edge bg-popover py-1.5 pr-1.5 pl-3 text-xs shadow-md low:gap-1 low:py-0.5 low:pr-0.5 low:pl-2">
      <KindIcon kind={EToolKind.PREFAB} className="size-3.5 shrink-0" />
      <p className="max-w-80 min-w-0 text-pretty wrap-anywhere low:truncate">{`${subject} ${names.length === 1 ? "was" : "were"} changed since ${names.length === 1 ? "its" : "their"} copies here.`}</p>

      <Button
        size="sm"
        onClick={() => {
          findCanvas()?.focus({ preventScroll: true });
          runCommand(ECommand.UPDATE_COPIES);
        }}
      >
        Bring up to date
      </Button>

      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={() => setDismissed([...dismissed, key])} />}>
          <X className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent side="top">Leave them as they are</TooltipContent>
      </Tooltip>
    </div>
  );
}

export default PrefabNotice;
