import { refreshParts } from "./part.helper.ts";
import { reloadIntoUpdate } from "./worker.helper.ts";



/**
 * @description
 * Open the editor again, with the project kept, for a part of it that could not be loaded and is there with nothing but that
 *
 * @returns A promise that settles once the page is being reloaded, or the editor stays as it is, which is said
 */
export async function reopenEditor(): Promise<void> {
  await refreshParts();
  await reloadIntoUpdate();
}
