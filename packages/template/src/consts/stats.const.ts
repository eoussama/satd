/**
 * @description
 * The needs, the level and the money of a player, as text
 */
export const STATS_SHEET = `@name "Player stats";

@palette "Player stats" {
  $ground: #121824FF;
  $raised: #212B3DFF;
  $line: #33405AFF;
  $text: #F1F4FAFF;
  $dim: #9BA7BEFF;
  $accent: #A78BFAFF;
  $ink: #FFFFFFFF;
  $food: #F2A33AFF;
  $drink: #4CB6F0FF;
  $sleep: #58D093FF;
}

@group needs {
  @group needs_back {
    piece: panel 1;
    piece-place: 158 372 132 62;
    piece-screen: 1920 1080;
    piece-settings: "color" $ground "corner" 8;

    stats_needs_back_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 154.6146 367.8815;
      text-size: 19.3125 24;
      color: $ground;
      font: 4;
    }

    stats_needs_back_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 273.7396 367.8815;
      text-size: 19.3125 24;
      color: $ground;
      font: 4;
    }

    stats_needs_back_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 154.6146 414.1037;
      text-size: 19.3125 24;
      color: $ground;
      font: 4;
    }

    stats_needs_back_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 273.7396 414.1037;
      text-size: 19.3125 24;
      color: $ground;
      font: 4;
    }

    stats_needs_back_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 163.5625 372;
      text-size: 120.875 62;
      color: $ground;
      font: 4;
    }

    stats_needs_back_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 158 378.9375;
      text-size: 132 48.125;
      color: $ground;
      font: 4;
    }
  }

  stats_need {
    text: "Food";
    position: 168 378.5;
    letter-size: 0.235 1;
    color: $text;
    shadow: 0;
  }

  @group need_bar {
    piece: bar 1;
    piece-place: 200 381 80 6;
    piece-screen: 1920 1080;
    piece-settings: "full" 74 "color" $food "background" $raised "border" 0 "direction" "across";

    stats_need_bar_back {
      part: "bar_back";
      scope: player;
      text: "LD_SPAC:white";
      position: 200 381;
      text-size: 80 6;
      color: $raised;
      font: 4;
    }

    stats_need_bar_fill {
      part: "bar_fill";
      scope: player;
      text: "LD_SPAC:white";
      position: 200 381;
      text-size: 59.2 6;
      color: $food;
      font: 4;
    }
  }

  stats_need_2 {
    text: "Water";
    position: 168 395.5;
    letter-size: 0.235 1;
    color: $text;
    shadow: 0;
  }

  @group need_bar_2 {
    piece: bar 1;
    piece-place: 200 398 80 6;
    piece-screen: 1920 1080;
    piece-settings: "full" 48 "color" $drink "background" $raised "border" 0 "direction" "across";

    stats_need_bar_2_back {
      part: "bar_back";
      scope: player;
      text: "LD_SPAC:white";
      position: 200 398;
      text-size: 80 6;
      color: $raised;
      font: 4;
    }

    stats_need_bar_2_fill {
      part: "bar_fill";
      scope: player;
      text: "LD_SPAC:white";
      position: 200 398;
      text-size: 38.4 6;
      color: $drink;
      font: 4;
    }
  }

  stats_need_3 {
    text: "Sleep";
    position: 168 412.5;
    letter-size: 0.235 1;
    color: $text;
    shadow: 0;
  }

  @group need_bar_3 {
    piece: bar 1;
    piece-place: 200 415 80 6;
    piece-screen: 1920 1080;
    piece-settings: "full" 86 "color" $sleep "background" $raised "border" 0 "direction" "across";

    stats_need_bar_3_back {
      part: "bar_back";
      scope: player;
      text: "LD_SPAC:white";
      position: 200 415;
      text-size: 80 6;
      color: $raised;
      font: 4;
    }

    stats_need_bar_3_fill {
      part: "bar_fill";
      scope: player;
      text: "LD_SPAC:white";
      position: 200 415;
      text-size: 68.8 6;
      color: $sleep;
      font: 4;
    }
  }
}

@group player {
  @group player_back {
    piece: panel 1;
    piece-place: 484 168 144 100;
    piece-screen: 1920 1080;
    piece-settings: "color" $ground "corner" 8;

    stats_player_back_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 480.6146 164.2074;
      text-size: 19.3125 24;
      color: $ground;
      font: 4;
    }

    stats_player_back_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 611.7396 164.2074;
      text-size: 19.3125 24;
      color: $ground;
      font: 4;
    }

    stats_player_back_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 480.6146 248.1778;
      text-size: 19.3125 24;
      color: $ground;
      font: 4;
    }

    stats_player_back_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 611.7396 248.1778;
      text-size: 19.3125 24;
      color: $ground;
      font: 4;
    }

    stats_player_back_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 489.5625 168;
      text-size: 132.875 100;
      color: $ground;
      font: 4;
    }

    stats_player_back_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 484 174.9375;
      text-size: 144 86.125;
      color: $ground;
      font: 4;
    }
  }

  @group level {
    piece: radial 1;
    piece-place: 492 178.0111 40 49.7778;
    piece-screen: 1920 1080;
    piece-settings: "full" 68 "dots" 40 "thickness" 4 "color" $accent "background" $line "middle" $raised "text-kind" "own" "text" "12" "text-color" $text;

    stats_level_middle {
      part: "radial_middle";
      scope: player;
      text: "LD_BEAT:chit";
      position: 482 165.5666;
      text-size: 60 74.6667;
      color: $raised;
      font: 4;
    }

    stats_level_step_40 {
      part: "radial_step_40";
      scope: player;
      text: "LD_BEAT:chit";
      position: 507.7049 178.772;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_39 {
      part: "radial_step_39";
      scope: player;
      text: "LD_BEAT:chit";
      position: 504.9344 179.5997;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_38 {
      part: "radial_step_38";
      scope: player;
      text: "LD_BEAT:chit";
      position: 502.3021 180.9566;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_37 {
      part: "radial_step_37";
      scope: player;
      text: "LD_BEAT:chit";
      position: 499.8727 182.8093;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_36 {
      part: "radial_step_36";
      scope: player;
      text: "LD_BEAT:chit";
      position: 497.7061 185.112;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_35 {
      part: "radial_step_35";
      scope: player;
      text: "LD_BEAT:chit";
      position: 495.8557 187.8082;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_34 {
      part: "radial_step_34";
      scope: player;
      text: "LD_BEAT:chit";
      position: 494.3669 190.8314;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_33 {
      part: "radial_step_33";
      scope: player;
      text: "LD_BEAT:chit";
      position: 493.2766 194.1073;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_32 {
      part: "radial_step_32";
      scope: player;
      text: "LD_BEAT:chit";
      position: 492.6114 197.555;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_31 {
      part: "radial_step_31";
      scope: player;
      text: "LD_BEAT:chit";
      position: 492.3879 201.0898;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_30 {
      part: "radial_step_30";
      scope: player;
      text: "LD_BEAT:chit";
      position: 492.6114 204.6246;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_29 {
      part: "radial_step_29";
      scope: player;
      text: "LD_BEAT:chit";
      position: 493.2766 208.0724;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_28 {
      part: "radial_step_28";
      scope: player;
      text: "LD_BEAT:chit";
      position: 494.3669 211.3482;
      text-size: 2.9092 3.6204;
      color: $line;
      font: 4;
    }

    stats_level_step_27 {
      part: "radial_step_27";
      scope: player;
      text: "LD_BEAT:chit";
      position: 495.8557 214.3714;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_26 {
      part: "radial_step_26";
      scope: player;
      text: "LD_BEAT:chit";
      position: 497.7061 217.0676;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_25 {
      part: "radial_step_25";
      scope: player;
      text: "LD_BEAT:chit";
      position: 499.8727 219.3704;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_24 {
      part: "radial_step_24";
      scope: player;
      text: "LD_BEAT:chit";
      position: 502.3021 221.223;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_23 {
      part: "radial_step_23";
      scope: player;
      text: "LD_BEAT:chit";
      position: 504.9344 222.5799;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_22 {
      part: "radial_step_22";
      scope: player;
      text: "LD_BEAT:chit";
      position: 507.7049 223.4076;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_21 {
      part: "radial_step_21";
      scope: player;
      text: "LD_BEAT:chit";
      position: 510.5454 223.6858;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_20 {
      part: "radial_step_20";
      scope: player;
      text: "LD_BEAT:chit";
      position: 513.3859 223.4076;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_19 {
      part: "radial_step_19";
      scope: player;
      text: "LD_BEAT:chit";
      position: 516.1564 222.5799;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_18 {
      part: "radial_step_18";
      scope: player;
      text: "LD_BEAT:chit";
      position: 518.7887 221.223;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_17 {
      part: "radial_step_17";
      scope: player;
      text: "LD_BEAT:chit";
      position: 521.2181 219.3704;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_16 {
      part: "radial_step_16";
      scope: player;
      text: "LD_BEAT:chit";
      position: 523.3847 217.0676;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_15 {
      part: "radial_step_15";
      scope: player;
      text: "LD_BEAT:chit";
      position: 525.2351 214.3714;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_14 {
      part: "radial_step_14";
      scope: player;
      text: "LD_BEAT:chit";
      position: 526.7238 211.3482;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_13 {
      part: "radial_step_13";
      scope: player;
      text: "LD_BEAT:chit";
      position: 527.8142 208.0724;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_12 {
      part: "radial_step_12";
      scope: player;
      text: "LD_BEAT:chit";
      position: 528.4793 204.6246;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_11 {
      part: "radial_step_11";
      scope: player;
      text: "LD_BEAT:chit";
      position: 528.7029 201.0898;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_10 {
      part: "radial_step_10";
      scope: player;
      text: "LD_BEAT:chit";
      position: 528.4793 197.555;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_9 {
      part: "radial_step_9";
      scope: player;
      text: "LD_BEAT:chit";
      position: 527.8142 194.1073;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_8 {
      part: "radial_step_8";
      scope: player;
      text: "LD_BEAT:chit";
      position: 526.7238 190.8314;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_7 {
      part: "radial_step_7";
      scope: player;
      text: "LD_BEAT:chit";
      position: 525.2351 187.8082;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_6 {
      part: "radial_step_6";
      scope: player;
      text: "LD_BEAT:chit";
      position: 523.3847 185.112;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_5 {
      part: "radial_step_5";
      scope: player;
      text: "LD_BEAT:chit";
      position: 521.2181 182.8093;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_4 {
      part: "radial_step_4";
      scope: player;
      text: "LD_BEAT:chit";
      position: 518.7887 180.9566;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_3 {
      part: "radial_step_3";
      scope: player;
      text: "LD_BEAT:chit";
      position: 516.1564 179.5997;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_2 {
      part: "radial_step_2";
      scope: player;
      text: "LD_BEAT:chit";
      position: 513.3859 178.772;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_step_1 {
      part: "radial_step_1";
      scope: player;
      text: "LD_BEAT:chit";
      position: 510.5454 178.4938;
      text-size: 2.9092 3.6204;
      color: $accent;
      font: 4;
    }

    stats_level_label {
      part: "radial_label";
      scope: player;
      text: "12";
      position: 512 197.3125;
      letter-size: 0.241 1.095;
      alignment: center;
      color: $text;
      shadow: 0;
    }
  }

  stats_name {
    scope: player;
    text: "Mia Torres";
    position: 540 184;
    letter-size: 0.27 1.15;
    color: $text;
    shadow: 0;
  }

  stats_rank {
    scope: player;
    text: "Mechanic";
    position: 540 199;
    letter-size: 0.223 0.95;
    color: $accent;
    shadow: 0;
  }

  stats_progress {
    scope: player;
    text: "1,360 of 2,000";
    position: 540 212;
    letter-size: 0.212 0.9;
    color: $dim;
    shadow: 0;
  }

  stats_bank_label {
    text: "Bank";
    position: 494 236;
    letter-size: 0.235 1;
    color: $dim;
    shadow: 0;
  }

  stats_bank {
    scope: player;
    text: "$84,120";
    position: 618 236;
    letter-size: 0.235 1;
    alignment: right;
    color: $text;
    shadow: 0;
  }

  stats_played_label {
    text: "Played";
    position: 494 250;
    letter-size: 0.235 1;
    color: $dim;
    shadow: 0;
  }

  stats_played {
    scope: player;
    text: "36 hours";
    position: 618 250;
    letter-size: 0.235 1;
    alignment: right;
    color: $text;
    shadow: 0;
  }
}
`;
