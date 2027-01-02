/**
 * @description
 * Somebody who talks, with answers to choose from, as text
 */
export const DIALOG_SHEET = `@name "Dialog";

@palette Dialog {
  $ground: #121824FF;
  $raised: #212B3DFF;
  $line: #33405AFF;
  $text: #F1F4FAFF;
  $dim: #9BA7BEFF;
  $accent: #F08A5DFF;
  $ink: #1B120DFF;
}

@group talk {
  @group talk_back {
    piece: panel 1;
    piece-place: 150 300 340 128;
    piece-screen: 1920 1080;
    piece-settings: "color" $ground "corner" 10;

    dialog_talk_back_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 145.8021 295.1185;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    dialog_talk_back_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 469.6771 295.1185;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    dialog_talk_back_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 145.8021 402.8815;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    dialog_talk_back_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 469.6771 402.8815;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    dialog_talk_back_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 157.0625 300;
      text-size: 325.875 128;
      color: $ground;
      font: 4;
    }

    dialog_talk_back_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 150 308.75;
      text-size: 340 110.5;
      color: $ground;
      font: 4;
    }
  }

  @group name_back {
    piece: panel 1;
    piece-place: 166 289 84 23;
    piece-screen: 1920 1080;
    piece-settings: "color" $accent "corner" 6;

    dialog_name_back_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 163.4271 285.9185;
      text-size: 14.4375 18;
      color: $accent;
      font: 4;
    }

    dialog_name_back_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 237.8021 285.9185;
      text-size: 14.4375 18;
      color: $accent;
      font: 4;
    }

    dialog_name_back_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 163.4271 297.1481;
      text-size: 14.4375 18;
      color: $accent;
      font: 4;
    }

    dialog_name_back_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 237.8021 297.1481;
      text-size: 14.4375 18;
      color: $accent;
      font: 4;
    }

    dialog_name_back_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 170.0625 289;
      text-size: 75.875 23;
      color: $accent;
      font: 4;
    }

    dialog_name_back_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 166 294.0625;
      text-size: 84 12.875;
      color: $accent;
      font: 4;
    }
  }

  dialog_name {
    scope: player;
    text: "Mechanic";
    position: 208 294.5;
    letter-size: 0.282 1.2;
    alignment: center;
    color: $ink;
    shadow: 0;
  }

  dialog_words {
    scope: player;
    text: "That engine has seen better days. I can have it~n~running by tonight, or you sell me the wreck.";
    position: 166 321;
    letter-size: 0.282 1.2;
    text-size: 480 10;
    color: $text;
    shadow: 0;
  }

  @group answer1 {
    dialog_answer_back {
      position: 167.5 356.5;
      letter-size: 0 1.8888888;
      text-size: 472.5 0;
      use-box: true;
      box-color: $raised;
      shadow: 0;
    }

    dialog_answer_key {
      text: "1";
      position: 176 359.5;
      letter-size: 0.259 1.1;
      color: $accent;
      shadow: 0;
    }

    dialog_answer {
      scope: player;
      text: "Repair it for $600";
      position: 190 359.5;
      letter-size: 0.259 1.1;
      text-size: 470 11;
      color: $text;
      shadow: 0;
      selectable: true;
    }
  }

  @group answer2 {
    dialog_answer_back_2 {
      position: 167.5 379;
      letter-size: 0 1.8888888;
      text-size: 472.5 0;
      use-box: true;
      box-color: $raised 170;
      shadow: 0;
    }

    dialog_answer_key_2 {
      text: "2";
      position: 176 382;
      letter-size: 0.259 1.1;
      color: $accent;
      shadow: 0;
    }

    dialog_answer_2 {
      scope: player;
      text: "What is it worth?";
      position: 190 382;
      letter-size: 0.259 1.1;
      text-size: 470 11;
      color: $dim;
      shadow: 0;
      selectable: true;
    }
  }

  @group answer3 {
    dialog_answer_back_3 {
      position: 167.5 401.5;
      letter-size: 0 1.8888888;
      text-size: 472.5 0;
      use-box: true;
      box-color: $raised 170;
      shadow: 0;
    }

    dialog_answer_key_3 {
      text: "3";
      position: 176 404.5;
      letter-size: 0.259 1.1;
      color: $accent;
      shadow: 0;
    }

    dialog_answer_3 {
      scope: player;
      text: "Maybe later";
      position: 190 404.5;
      letter-size: 0.259 1.1;
      text-size: 470 11;
      color: $dim;
      shadow: 0;
      selectable: true;
    }
  }
}
`;
