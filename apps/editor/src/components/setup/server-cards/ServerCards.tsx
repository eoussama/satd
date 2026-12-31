import type { TPawnTarget } from "@satd/pawn";
import type { JSX } from "react";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { EPawnTarget } from "@satd/pawn";
import { TARGET_CHOICES } from "../../../core/consts/pawn-options.const.ts";
import { SETUP_TILE } from "../../../core/consts/setup.const.ts";
import { setNewProjects } from "../../../core/setup/choice.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";



/**
 * @description
 * Two lines of the code each server is given, in three parts each: what the two servers have in common, what is of this one alone, and the rest.
 * ServerCards.test.tsx holds them to the code that is written.
 */
const LINES: Readonly<Record<TPawnTarget, ReadonlyArray<readonly [before: string, own: string, after: string]>>> = {
  [EPawnTarget.OPEN_MP]: [["TextDraw", "Colour", "(title, gold);"], ["TextDrawUseBox(title, ", "true", ");"]],
  [EPawnTarget.SAMP]: [["TextDraw", "Color", "(title, gold);"], ["TextDrawUseBox(title, ", "1", ");"]],
};

/**
 * @description
 * The servers the code of new projects can be written for, each by two lines of what is written for it, with what tells it from the other in blue.
 * The one it is for is framed, and the new project behind the setup is for one that is picked at once.
 *
 * @returns The rendered cards
 */
function ServerCards(): JSX.Element {
  const server = useSettingsStore(state => state.settings.editor.server);

  /**
   * @description
   * Start new projects for the server that was picked. A click on the one they are for lets go of its card, and changes nothing.
   *
   * @param pressed - The server whose card is pressed now, or nothing when none is
   */
  const pick = (pressed: string | undefined): void => {
    const picked = TARGET_CHOICES.find(({ value }) => value === pressed);

    if (picked !== undefined) {
      setNewProjects({ server: picked.value });
    }
  };

  return (
    <ToggleGroup className="grid grid-cols-2 gap-2 max-sm:grid-cols-1" value={[server]} onValueChange={([pressed]) => pick(pressed)}>
      {TARGET_CHOICES.map(({ value, label }) => (
        <Toggle key={value} value={value} className={SETUP_TILE}>
          <span aria-hidden="true" dir="ltr" className="flex h-12 flex-col justify-center overflow-hidden bg-stage px-3 text-left font-mono text-[0.6875rem] leading-4 text-muted-foreground forced-colors:bg-transparent">
            {LINES[value].map(([before, own, after]) => (
              <span key={before} className="whitespace-pre">
                {before}
                <span className="text-primary">{own}</span>
                {after}
              </span>
            ))}
          </span>

          <span className="border-t py-1 text-center">{label}</span>
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export default ServerCards;
