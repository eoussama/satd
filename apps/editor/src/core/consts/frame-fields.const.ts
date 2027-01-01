import type { IFrameField, TFrameKey } from "../types/frame-field.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * The numbers of the frame around a group, by which all that is in it is moved and scaled
 */
export const FRAME_FIELDS: Readonly<Record<TFrameKey, IFrameField>> = {
  x: { key: "x", label: "X", title: t("common.positionX"), hint: t("frameFields.whereWhatTheGameDrawsOfThe"), action: t("common.move") },
  y: { key: "y", label: "Y", title: t("common.positionY"), hint: t("frameFields.whereWhatTheGameDrawsOfThe2"), action: t("common.move") },
  width: { key: "width", label: "W", title: t("frameFields.sizeWidth"), hint: t("frameFields.howWideWhatTheGameDrawsOf"), action: t("common.resize"), min: 1 },
  height: { key: "height", label: "H", title: t("frameFields.sizeHeight"), hint: t("frameFields.howHighWhatTheGameDrawsOf"), action: t("common.resize"), min: 1 },
};
