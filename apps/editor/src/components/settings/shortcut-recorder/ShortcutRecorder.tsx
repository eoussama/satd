import type { JSX, KeyboardEvent } from "react";

import type { IShortcutRecorderProps } from "../../../core/types/props/shortcut-recorder.props.type.ts";

import { formatShortcut } from "@satd/keymap";
import { t } from "@satd/language";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { ERecording } from "../../../core/enums/recording.enum.ts";
import { readRecording } from "../../../core/shortcuts/record.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useAnnounceStore } from "../../../state/announce.state.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A button that records a shortcut. It shows a shortcut, or a plus where one is added. A click starts the recording:
 * the button then asks for a shortcut, and the next one pressed is told and ends it.
 * Escape gives the recording up, and so does leaving the button, which Tab does. A second click gives it up as well.
 * While it records, every key is its own: none runs a command, closes the dialog it is in or clicks the button.
 * A screen reader is told what the button asks for, and what was recorded: the button keeps its name, and only shows the one and the other.
 *
 * @param props - The shortcut recorder props
 * @returns The rendered button
 */
function ShortcutRecorder(props: IShortcutRecorderProps): JSX.Element {
  const { label, name, onRecord } = props;
  const [recording, setRecording] = useState(false);
  const pressedRef = useRef(false);

  /**
   * @description
   * Take the key pressed while recording: the shortcut it makes, the end of the recording, or nothing yet
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (!recording) {
      return;
    }

    const { step, shortcut } = readRecording(event, getPlatform());

    if (step === ERecording.LEAVE) {
      return;
    }

    // The key is the recorder's, whatever it is: it goes no further, and does not do what it does to a button.
    event.preventDefault();
    event.stopPropagation();
    pressedRef.current = true;

    if (step === ERecording.WAIT) {
      return;
    }

    setRecording(false);

    if (shortcut !== null) {
      useAnnounceStore.getState().say(t("settings.shortcutRecorded", { shortcut: formatShortcut(shortcut, getPlatform()) }));
      onRecord(shortcut);
    }
  };

  /**
   * @description
   * Start the recording, or give it up when it goes on
   */
  const onClick = (): void => {
    setRecording(!recording);

    if (!recording) {
      useAnnounceStore.getState().say(t("settings.pressAShortcutEscapeGivesUp"));
    }
  };

  /**
   * @description
   * Keep the key that ended a recording from clicking the button as it comes up, which Space would
   *
   * @param event - The key coming up
   */
  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>): void => {
    if (pressedRef.current) {
      pressedRef.current = false;
      event.preventDefault();
    }
  };

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <Button
            variant="outline"
            size={label === null && !recording ? "icon-sm" : "sm"}
            aria-label={name}
            aria-pressed={recording}
            aria-description={recording ? t("settings.pressAShortcutEscapeGivesUp") : undefined}
            data-recording={recording ? "" : undefined}
            className={cn("min-w-6 font-normal tabular-nums", label !== null && "bg-stage px-1.5 text-foreground", recording && "border-ring px-1.5 text-muted-foreground ring-2 ring-ring/40")}
            onClick={onClick}
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onBlur={() => setRecording(false)}
          />
        )}
      >
        {recording ? t("settings.pressAShortcut") : label ?? <Plus className="size-3.5" />}
      </TooltipTrigger>

      <TooltipContent>{recording ? t("settings.escapeGivesUp") : label === null ? t("settings.addAShortcut") : t("settings.changeTheShortcut")}</TooltipContent>
    </Tooltip>
  );
}

export default ShortcutRecorder;
