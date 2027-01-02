import type { TColor } from "@satd/model";
import type { ITemplate } from "@satd/template";



/**
 * @description
 * The folder the pictures of the templates are in, from the page
 */
const PICTURE_FOLDER = "./templates";

/**
 * @description
 * Tell where the picture of a template is
 *
 * @param template - The template
 * @param color - The color it has, which is one of its own
 * @returns The address, from the page
 */
export function getTemplatePicture(template: ITemplate, color: TColor): string {
  return `${PICTURE_FOLDER}/${template.id}-${template.colors.indexOf(color) + 1}.webp`;
}
