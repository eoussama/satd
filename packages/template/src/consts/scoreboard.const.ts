/**
 * @description
 * The players of the server in pages, with their ping, as text
 */
export const SCOREBOARD_SHEET = `@name "Scoreboard";

@palette Scoreboard {
  $ground: #121824FF;
  $raised: #212B3DFF;
  $line: #33405AFF;
  $text: #F1F4FAFF;
  $dim: #9BA7BEFF;
  $accent: #3D8BFFFF;
  $ink: #FFFFFFFF;
  $good: #58D093FF;
  $fair: #F2C14EFF;
}

@group scoreboard {
  @group window {
    piece: window 1;
    piece-place: 130 123 380 262;
    piece-screen: 1920 1080;
    piece-settings: "text" "Players" "text-color" $text "bar-color" $raised "bar-height" 32 "color" $ground "corner" 10;

    scores_window_bar_left {
      part: "window_bar_left";
      text: "LD_BEAT:chit";
      position: 125.8021 117.9926;
      text-size: 24.1875 30;
      color: $raised;
      font: 4;
    }

    scores_window_bar_right {
      part: "window_bar_right";
      text: "LD_BEAT:chit";
      position: 489.6771 117.9926;
      text-size: 24.1875 30;
      color: $raised;
      font: 4;
    }

    scores_window_bar {
      part: "window_bar";
      text: "LD_SPAC:white";
      position: 137.0625 123;
      text-size: 365.875 32;
      color: $raised;
      font: 4;
    }

    scores_window_bar_sides {
      part: "window_bar_sides";
      text: "LD_SPAC:white";
      position: 130 131.75;
      text-size: 380 23.25;
      color: $raised;
      font: 4;
    }

    scores_window_bottom_left {
      part: "window_bottom_left";
      text: "LD_BEAT:chit";
      position: 125.8021 360.1556;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    scores_window_bottom_right {
      part: "window_bottom_right";
      text: "LD_BEAT:chit";
      position: 489.6771 360.1556;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    scores_window_body {
      part: "window_body";
      text: "LD_SPAC:white";
      position: 137.0625 155;
      text-size: 365.875 230;
      color: $ground;
      font: 4;
    }

    scores_window_body_sides {
      part: "window_body_sides";
      text: "LD_SPAC:white";
      position: 130 155;
      text-size: 380 221.25;
      color: $ground;
      font: 4;
    }

    scores_window_title {
      part: "window_title";
      text: "Players";
      position: 136.4375 132.375;
      letter-size: 0.32 1.3;
      text-size: 503.5625 0;
      color: $text;
      shadow: 0;
    }
  }

  scores_online {
    text: "48 of 100";
    position: 496 133;
    letter-size: 0.282 1.2;
    alignment: right;
    color: $accent;
    shadow: 0;
  }

  scores_head {
    text: "ID";
    position: 148 163;
    letter-size: 0.223 0.95;
    color: $dim;
    shadow: 0;
  }

  scores_head_2 {
    text: "Name";
    position: 184 163;
    letter-size: 0.223 0.95;
    color: $dim;
    shadow: 0;
  }

  scores_head_3 {
    text: "Score";
    position: 424 163;
    letter-size: 0.223 0.95;
    alignment: right;
    color: $dim;
    shadow: 0;
  }

  scores_head_4 {
    text: "Ping";
    position: 492 163;
    letter-size: 0.223 0.95;
    alignment: right;
    color: $dim;
    shadow: 0;
  }

  @group line1 {
    scores_line_id {
      scope: player;
      text: "0";
      position: 148 183;
      letter-size: 0.247 1.05;
      color: $dim;
      shadow: 0;
    }

    scores_line_name {
      scope: player;
      text: "Leo_Brandt";
      position: 184 183;
      letter-size: 0.247 1.05;
      text-size: 380 10;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    scores_line_score {
      scope: player;
      text: "412";
      position: 424 183;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $text;
      shadow: 0;
    }

    scores_line_ping {
      scope: player;
      text: "31";
      position: 492 183;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $good;
      shadow: 0;
    }
  }

  @group line2 {
    scores_line_back {
      position: 141.5 202;
      letter-size: 0 1.9444444;
      text-size: 498.5 0;
      use-box: true;
      box-color: $raised 150;
      shadow: 0;
    }

    scores_line_id_2 {
      scope: player;
      text: "3";
      position: 148 205.5;
      letter-size: 0.247 1.05;
      color: $dim;
      shadow: 0;
    }

    scores_line_name_2 {
      scope: player;
      text: "Ana_Kovac";
      position: 184 205.5;
      letter-size: 0.247 1.05;
      text-size: 380 10;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    scores_line_score_2 {
      scope: player;
      text: "388";
      position: 424 205.5;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $text;
      shadow: 0;
    }

    scores_line_ping_2 {
      scope: player;
      text: "44";
      position: 492 205.5;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $good;
      shadow: 0;
    }
  }

  @group line3 {
    scores_line_back_2 {
      position: 141.5 224.5;
      letter-size: 0 1.9444444;
      text-size: 498.5 0;
      use-box: true;
      box-color: $accent;
      shadow: 0;
    }

    scores_line_id_3 {
      scope: player;
      text: "4";
      position: 148 228;
      letter-size: 0.247 1.05;
      color: $ink;
      shadow: 0;
    }

    scores_line_name_3 {
      scope: player;
      text: "Mia_Torres";
      position: 184 228;
      letter-size: 0.247 1.05;
      text-size: 380 10;
      color: $ink;
      shadow: 0;
      selectable: true;
    }

    scores_line_score_3 {
      scope: player;
      text: "365";
      position: 424 228;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $ink;
      shadow: 0;
    }

    scores_line_ping_3 {
      scope: player;
      text: "28";
      position: 492 228;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $ink;
      shadow: 0;
    }
  }

  @group line4 {
    scores_line_back_3 {
      position: 141.5 247;
      letter-size: 0 1.9444444;
      text-size: 498.5 0;
      use-box: true;
      box-color: $raised 150;
      shadow: 0;
    }

    scores_line_id_4 {
      scope: player;
      text: "7";
      position: 148 250.5;
      letter-size: 0.247 1.05;
      color: $dim;
      shadow: 0;
    }

    scores_line_name_4 {
      scope: player;
      text: "Tom_Weller";
      position: 184 250.5;
      letter-size: 0.247 1.05;
      text-size: 380 10;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    scores_line_score_4 {
      scope: player;
      text: "301";
      position: 424 250.5;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $text;
      shadow: 0;
    }

    scores_line_ping_4 {
      scope: player;
      text: "62";
      position: 492 250.5;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $good;
      shadow: 0;
    }
  }

  @group line5 {
    scores_line_id_5 {
      scope: player;
      text: "9";
      position: 148 273;
      letter-size: 0.247 1.05;
      color: $dim;
      shadow: 0;
    }

    scores_line_name_5 {
      scope: player;
      text: "Nora_Lind";
      position: 184 273;
      letter-size: 0.247 1.05;
      text-size: 380 10;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    scores_line_score_5 {
      scope: player;
      text: "274";
      position: 424 273;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $text;
      shadow: 0;
    }

    scores_line_ping_5 {
      scope: player;
      text: "51";
      position: 492 273;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $good;
      shadow: 0;
    }
  }

  @group line6 {
    scores_line_back_4 {
      position: 141.5 292;
      letter-size: 0 1.9444444;
      text-size: 498.5 0;
      use-box: true;
      box-color: $raised 150;
      shadow: 0;
    }

    scores_line_id_6 {
      scope: player;
      text: "12";
      position: 148 295.5;
      letter-size: 0.247 1.05;
      color: $dim;
      shadow: 0;
    }

    scores_line_name_6 {
      scope: player;
      text: "Kenji_Mori";
      position: 184 295.5;
      letter-size: 0.247 1.05;
      text-size: 380 10;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    scores_line_score_6 {
      scope: player;
      text: "233";
      position: 424 295.5;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $text;
      shadow: 0;
    }

    scores_line_ping_6 {
      scope: player;
      text: "118";
      position: 492 295.5;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $fair;
      shadow: 0;
    }
  }

  @group line7 {
    scores_line_id_7 {
      scope: player;
      text: "15";
      position: 148 318;
      letter-size: 0.247 1.05;
      color: $dim;
      shadow: 0;
    }

    scores_line_name_7 {
      scope: player;
      text: "Omar_Haddad";
      position: 184 318;
      letter-size: 0.247 1.05;
      text-size: 380 10;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    scores_line_score_7 {
      scope: player;
      text: "190";
      position: 424 318;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $text;
      shadow: 0;
    }

    scores_line_ping_7 {
      scope: player;
      text: "39";
      position: 492 318;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $good;
      shadow: 0;
    }
  }

  @group line8 {
    scores_line_back_5 {
      position: 141.5 337;
      letter-size: 0 1.9444444;
      text-size: 498.5 0;
      use-box: true;
      box-color: $raised 150;
      shadow: 0;
    }

    scores_line_id_8 {
      scope: player;
      text: "18";
      position: 148 340.5;
      letter-size: 0.247 1.05;
      color: $dim;
      shadow: 0;
    }

    scores_line_name_8 {
      scope: player;
      text: "Ivy_Chen";
      position: 184 340.5;
      letter-size: 0.247 1.05;
      text-size: 380 10;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    scores_line_score_8 {
      scope: player;
      text: "124";
      position: 424 340.5;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $text;
      shadow: 0;
    }

    scores_line_ping_8 {
      scope: player;
      text: "47";
      position: 492 340.5;
      letter-size: 0.247 1.05;
      alignment: right;
      color: $good;
      shadow: 0;
    }
  }

  scores_page {
    scope: player;
    text: "Page 1 of 6";
    position: 320 366;
    letter-size: 0.223 0.95;
    alignment: center;
    color: $dim;
    shadow: 0;
  }

  scores_back {
    text: "Back";
    position: 148 366;
    letter-size: 0.223 0.95;
    text-size: 180 10;
    color: $dim;
    shadow: 0;
    selectable: true;
  }

  scores_next {
    text: "Next";
    position: 492 366;
    letter-size: 0.223 0.95;
    alignment: right;
    color: $accent;
    shadow: 0;
  }
}
`;
