import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import { reloadIntoUpdate } from "../../../core/app/worker.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { EOfflineStatus } from "../../../core/enums/offline-status.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { Button } from "../../ui/button.tsx";
import SettingGroup from "../setting-group/SettingGroup.tsx";
import SettingRow from "../setting-row/SettingRow.tsx";



/**
 * @description
 * What the about section says of the editor as an app, as the app store has it:
 *
 * - Whether the browser keeps the editor itself, so that it works with no network, or did not.
 * - That a new version is ready, with the button that reloads the editor into it.
 * - That the editor can be installed, with the button that runs the command for it, only where the browser offers to.
 *
 * Each is there only while it is so, and with none of them the group is not there at all,
 * as in an editor that is not the published one.
 *
 * @returns The rendered group, or nothing while there is nothing to say
 */
function AppStatus(): TNullable<JSX.Element> {
  const offline = useAppStore(state => state.offline);
  const update = useAppStore(state => state.update);
  const installable = useAppStore(state => state.installable);
  const install = useCommand(ECommand.INSTALL);

  if (offline === EOfflineStatus.NONE && !update && !installable) {
    return null;
  }

  return (
    <SettingGroup title="The app">
      {offline === EOfflineStatus.READY && (
        <p className="py-1 text-pretty">
          SATD works with no network. This browser keeps the editor itself, with your projects and your settings.
        </p>
      )}

      {offline === EOfflineStatus.FAILED && (
        <p className="py-1 text-pretty">
          This browser did not keep the editor itself, so SATD opens only with a network.
        </p>
      )}

      {update && (
        <SettingRow label="A new version is ready" hint="It takes over when you reload from here, or once every window of SATD is closed. Your project is kept.">
          <Button variant="outline" aria-label="Reload into the new version" onClick={() => void reloadIntoUpdate()}>Reload</Button>
        </SettingRow>
      )}

      {installable && (
        <SettingRow label={install.title} hint="As an app, with a window and an icon of its own.">
          <Button variant="outline" aria-label={install.title} onClick={install.run}>Install</Button>
        </SettingRow>
      )}
    </SettingGroup>
  );
}

export default AppStatus;
