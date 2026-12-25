import { createTextDraw, EAlignment, EFont } from "@satd/model";
import { EPawnArgument } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { readArgument } from "./argument.helper.ts";



const TEXTDRAW = createTextDraw({
  id: "a",
  name: "a",
  text: "hello",
  position: { x: 1, y: 2 },
  letterSize: { x: 3, y: 4 },
  textSize: { x: 5, y: 6 },
  alignment: EAlignment.RIGHT,
  color: 7,
  useBox: true,
  boxColor: 8,
  shadow: 9,
  outline: 10,
  backgroundColor: 11,
  font: EFont.PREVIEW,
  proportional: false,
  selectable: true,
  preview: { model: 411, rotation: { x: 12, y: 13, z: 14 }, zoom: 15, vehicleColors: [16, 17] },
});

describe("the value of a TextDraw a script passes for an argument", () => {
  it("should be the one the TextDraw holds, for every argument there is", () => {
    expect(Object.fromEntries(Object.values(EPawnArgument).map(argument => [argument, readArgument(TEXTDRAW, argument)]))).toEqual({
      "position.x": 1,
      "position.y": 2,
      "text": "hello",
      "letterSize.x": 3,
      "letterSize.y": 4,
      "textSize.x": 5,
      "textSize.y": 6,
      "alignment": 3,
      "color": 7,
      "useBox": true,
      "boxColor": 8,
      "shadow": 9,
      "outline": 10,
      "backgroundColor": 11,
      "font": 5,
      "proportional": false,
      "selectable": true,
      "preview.model": 411,
      "preview.rotation.x": 12,
      "preview.rotation.y": 13,
      "preview.rotation.z": 14,
      "preview.zoom": 15,
      "preview.vehicleColors[0]": 16,
      "preview.vehicleColors[1]": 17,
    });
  });
});
