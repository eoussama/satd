/**
 * @description
 * The words every screen is written with, which a link points back to and need not hold: what is written most often comes last, where pointing to it takes the least.
 * It is a part of the form of a link. Another word in it would be another form, and no link that was ever made would open with it.
 */
export const WORDS = `
@settings {
  $name: "";
}
// /* */
"hud:radar_propertyG" "hud:radar_police" "hud:radar_hostpital" "hud:radar_ammugun" "hud:radar_cash" "hud:radar_centre" "hud:radar_dateFood" "hud:radar_
    prefab: "";
    prefab-version: 1798867944000;
    prefab-place: 0 0;
    prefab-scale: 1 1;
    prefab-without: "
    prefab-arranged: true;
    prefab-settings: "
    preview-model: 411;
    preview-rotation: -16 0 -55;
    preview-zoom: 0.9;
    preview-vehicle-colors: 1 1;
    font: 5;
    piece: gradient 1;
    piece-settings: "from" #000000FF "to" #00000000 "direction" "down" "steps" 12;
    piece: frame 1;
    piece-settings: "color" #FFFFFFFF "thickness" 1;
    piece: radial 1;
    piece-settings: "full" 72 "dots" 24 "thickness" 8 "color" $accent "background" $raised "middle" $ground "text-kind" "percent" "own" "none" "text" "60%" "text-color" $text;
    piece: window 1;
    piece-settings: "text" "Shop" "text-color" $text "bar-color" $line "bar-height" 20 "color" $ground "corner" 8;
    piece: bar 1;
    piece-settings: "full" 60 "color" $accent "background" $raised "border" 1 "direction" "across" "up";
    piece-without: "
    piece-arranged: true;
    own: "position, color, text";
    part: "
    origin: 0 0;
    id: "
    scope: global;
    proportional: false;
    selectable: false;
    use-box: true;
    box-color: #00000080;
    background-color: #000000FF;
    outline: 1;
    alignment: right;
    font: 0;
    font: 2;
    font: 3;
@name "

@palette Main {
  $background: #000000FF;
  $ground: #10141FFF;
  $raised: #1B2231FF;
  $line: #2C3549FF;
  $text: #FFFFFFFF;
  $dim: #9AA5BDFF;
  $accent: #3D8BFFFF;
  $ink: #FFFFFFFF;
  $good: #58D093FF;
  $bad: #E5484DFF;
}
_title _label _name _value _text _icon _back _fill _button _close _row_1 _row_2 _item card panel money health player

  @group button {
    piece: button 1;
    piece-place: 230 238 180 26;
    piece-screen: 1920 1080;
    piece-settings: "text" "Buy" "text-color" $text "color" $accent "corner" 5;
    piece-names: "button_*";
  }

  @group panel {
    piece: panel 1;
    piece-place: 212 104 216 236;
    piece-screen: 1920 1080;
    piece-settings: "color" $ground "corner" 10;
    piece-names: "panel_*";
  }

  dot {
    text: "LD_BEAT:chit";
    position: 200 100;
    text-size: 10 12;
    color: $accent;
    shadow: 0;
    font: 4;
  }

  line {
    text: "LD_SPAC:white";
    position: 200 100;
    text-size: 100 20;
    color: $line;
    shadow: 0;
    font: 4;
    selectable: true;
  }

  label {
    scope: player;
    text: "
    position: 320 120;
    letter-size: 0.25 1;
    text-size: 400 12;
    alignment: center;
    color: #FFFFFFFF;
    shadow: 0;
  }
}
`;
