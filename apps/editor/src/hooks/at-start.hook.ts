import { isAtStart } from "../core/start/shown.helper.ts";
import { useProjectStore } from "../state/project.state.ts";
import { useTabsStore } from "../state/tabs.state.ts";



/**
 * @description
 * Tell a component whether the start page shows in place of a project, and keep it up to date
 *
 * @returns True while it does, false otherwise
 */
export function useAtStart(): boolean {
  const id = useProjectStore(state => state.id);

  return useTabsStore(() => id !== "" && isAtStart());
}
