import type { IDocument } from "@satd/model";

import { createDocument, createTextDraw, EAlignment, EFont, EScope } from "@satd/model";



/**
 * @description
 * One of the six screens of the reference: its text, and the document the text is
 */
export interface IScreen {

  /**
   * @description
   * What the screen is, as the reference titles it
   */
  readonly title: string;

  /**
   * @description
   * The sheet, as the reference has it
   */
  readonly source: string;

  /**
   * @description
   * The document the sheet describes
   */
  readonly document: IDocument;
}

/**
 * @description
 * Screen A: one line of centered text with an outline
 */
const WELCOME: IScreen = {
  title: "A. One line of centered text with an outline",
  source: `welcome {
  text: "Welcome to San Andreas";
  position: 320 200;
  alignment: center;
  outline: 1;
}
`,
  document: createDocument({
    name: "",
    textdraws: [
      createTextDraw({ id: "welcome", name: "welcome", text: "Welcome to San Andreas", position: { x: 320, y: 200 }, alignment: EAlignment.CENTER, outline: 1 }),
    ],
  }),
};

/**
 * @description
 * The sheet of screen B, with a place left for the color of the box, of the title and of the body
 *
 * @param definitions - What stands between the name of the document and the panel
 * @param box - The color of the box, as it is written
 * @param title - The color of the title, as it is written
 * @param body - The declaration that colors the body, with the blanks and the line end around it, or nothing
 * @returns The sheet
 */
function panelSheet(definitions: string, box: string, title: string, body: string): string {
  return `@name "Bank";

${definitions}@group panel {
  origin: 200 140;

  // The box. Its text is left out, so it is "_", a blank: the box is all it draws.
  back {
    letter-size: 0.48 7;
    text-size: 240 0;
    use-box: true;
    box-color: ${box};
  }

  title {
    text: "Bank of San Andreas";
    position: 8 4;
    letter-size: 0.36 1.4;
    color: ${title};
    font: 3;
  }

  @group body {
    origin: 8 26;
    letter-size: 0.25 1;
${body}    shadow: 1;

    balance {
      text: "Balance: ~g~$1,500";
    }

    debt {
      text: "Debt: ~r~$200";
      position: 0 12;
    }
  }
}
`;
}

/**
 * @description
 * The document of screen B, in the colors it is given
 *
 * @param box - The color of the box
 * @param title - The color of the title
 * @param body - The color of the two lines of the body, which is the default if not given
 * @returns The document
 */
function panelDocument(box: number, title: number, body?: number): IDocument {
  return createDocument({
    name: "Bank",
    textdraws: [
      createTextDraw({ id: "back", name: "back", group: "panel", position: { x: 200, y: 140 }, letterSize: { x: 0.48, y: 7 }, textSize: { x: 440, y: 0 }, useBox: true, boxColor: box }),
      createTextDraw({ id: "title", name: "title", group: "panel", text: "Bank of San Andreas", position: { x: 208, y: 144 }, letterSize: { x: 0.36, y: 1.4 }, color: title, font: EFont.PRICEDOWN }),
      createTextDraw({ id: "balance", name: "balance", group: "body", text: "Balance: ~g~$1,500", position: { x: 208, y: 166 }, letterSize: { x: 0.25, y: 1 }, color: body, shadow: 1 }),
      createTextDraw({ id: "debt", name: "debt", group: "body", text: "Debt: ~r~$200", position: { x: 208, y: 178 }, letterSize: { x: 0.25, y: 1 }, color: body, shadow: 1 }),
    ],
    groups: [{ id: "panel", name: "panel", group: null }, { id: "body", name: "body", group: "panel" }],
  });
}

/**
 * @description
 * Screen B: a panel, with a box, a title and two lines of body text
 */
const PANEL: IScreen = {
  title: "B. A panel: a box, a title and two lines of body text",
  source: panelSheet("", "#000000B4", "#F2C14E", ""),
  document: panelDocument(0x000000B4, 0xF2C14EFF),
};

/**
 * @description
 * Screen C: a menu of five rows that differ only in their text and their y
 */
const MENU: IScreen = {
  title: "C. A menu of five rows that differ only in their text and their y",
  source: `@group menu {
  origin: 320 150;
  letter-size: 0.3 1.2;
  alignment: center;
  outline: 1;
  font: 2;

  resume { text: "Resume"; }
  stats { text: "Statistics"; position: 0 18; }
  options { text: "Options"; position: 0 36; }
  credits { text: "Credits"; position: 0 54; }
  quit { text: "Quit"; position: 0 72; }
}
`,
  document: createDocument({
    name: "",
    textdraws: [["resume", "Resume", 150], ["stats", "Statistics", 168], ["options", "Options", 186], ["credits", "Credits", 204], ["quit", "Quit", 222]].map(([name, text, y]) =>
      createTextDraw({ id: String(name), name: String(name), group: "menu", text: String(text), position: { x: 320, y: Number(y) }, letterSize: { x: 0.3, y: 1.2 }, alignment: EAlignment.CENTER, outline: 1, font: EFont.MENU })),
    groups: [{ id: "menu", name: "menu", group: null }],
  }),
};

/**
 * @description
 * Screen D: a sprite and a model preview
 */
const PICTURES: IScreen = {
  title: "D. A sprite and a model preview",
  source: `logo {
  text: "hud:radardisc";
  position: 40 300;
  text-size: 48 48;
  color: white;
  font: 4;
}

car {
  position: 100 280;
  text-size: 120 90;
  color: white;
  background-color: transparent;
  font: 5;
  preview-model: 411;
  preview-rotation: -16 0 -55;
  preview-zoom: 0.9;
  preview-vehicle-colors: 6 1;
}
`,
  document: createDocument({
    name: "",
    textdraws: [
      createTextDraw({ id: "logo", name: "logo", text: "hud:radardisc", position: { x: 40, y: 300 }, textSize: { x: 48, y: 48 }, color: 0xFFFFFFFF, font: EFont.SPRITE }),
      createTextDraw({
        id: "car",
        name: "car",
        position: { x: 100, y: 280 },
        textSize: { x: 120, y: 90 },
        color: 0xFFFFFFFF,
        backgroundColor: 0x00000000,
        font: EFont.PREVIEW,
        preview: { model: 411, rotation: { x: -16, y: 0, z: -55 }, zoom: 0.9, vehicleColors: [6, 1] },
      }),
    ],
  }),
};

/**
 * @description
 * Screen E: a per-player, selectable button whose text holds a color token, a key token, a double quote,
 * a backslash and an accented letter
 */
const BUTTON: IScreen = {
  title: "E. A per-player, selectable button",
  source: `sprint {
  scope: player;
  text: "~r~Sprint ~w~(~k~~PED_SPRINT~) \\"El Niño\\" C:\\\\";
  position: 320 380;
  text-size: 16 220;
  alignment: center;
  use-box: true;
  box-color: #00000096;
  selectable: true;
}
`,
  document: createDocument({
    name: "",
    textdraws: [
      createTextDraw({
        id: "sprint",
        name: "sprint",
        scope: EScope.PLAYER,
        text: "~r~Sprint ~w~(~k~~PED_SPRINT~) \"El Niño\" C:\\",
        position: { x: 320, y: 380 },
        textSize: { x: 16, y: 220 },
        alignment: EAlignment.CENTER,
        useBox: true,
        boxColor: 0x00000096,
        selectable: true,
      }),
    ],
  }),
};

/**
 * @description
 * Screen F: screen B in a second set of colors, each named once
 */
const THEMED: IScreen = {
  title: "F. Screen B in a second set of colors, each named once",
  source: panelSheet("$panel: #1D3557E6;\n$title: #F1FAEE;\n$body: #A8DADC;\n\n", "$panel", "$title", "    color: $body;\n").replace("  // The box. Its text is left out, so it is \"_\", a blank: the box is all it draws.\n", ""),
  document: panelDocument(0x1D3557E6, 0xF1FAEEFF, 0xA8DADCFF),
};

/**
 * @description
 * The six screens of the reference, A to F.
 * See "The six screens" in docs/dsl.md.
 */
export const SCREENS: ReadonlyArray<IScreen> = [WELCOME, PANEL, MENU, PICTURES, BUTTON, THEMED];
