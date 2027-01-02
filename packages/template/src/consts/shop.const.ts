/**
 * @description
 * A shop with a list, the details of what is chosen and its price, as text
 */
export const SHOP_SHEET = `@name "Shop";

@palette Shop {
  $ground: #121824FF;
  $raised: #212B3DFF;
  $line: #33405AFF;
  $text: #F1F4FAFF;
  $dim: #9BA7BEFF;
  $accent: #F2C14EFF;
  $ink: #161A22FF;
}

@group shop {
  @group card {
    piece: panel 1;
    piece-place: 130 123 380 262;
    piece-screen: 1920 1080;
    piece-settings: "color" $ground "corner" 10;

    shop_card_top_left {
      part: "panel_top_left";
      text: "LD_BEAT:chit";
      position: 125.8021 117.9926;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    shop_card_top_right {
      part: "panel_top_right";
      text: "LD_BEAT:chit";
      position: 489.6771 117.9926;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    shop_card_bottom_left {
      part: "panel_bottom_left";
      text: "LD_BEAT:chit";
      position: 125.8021 360.1556;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    shop_card_bottom_right {
      part: "panel_bottom_right";
      text: "LD_BEAT:chit";
      position: 489.6771 360.1556;
      text-size: 24.1875 30;
      color: $ground;
      font: 4;
    }

    shop_card_fill {
      part: "panel_fill";
      text: "LD_SPAC:white";
      position: 137.0625 123;
      text-size: 365.875 262;
      color: $ground;
      font: 4;
    }

    shop_card_sides {
      part: "panel_sides";
      text: "LD_SPAC:white";
      position: 130 131.75;
      text-size: 380 244.5;
      color: $ground;
      font: 4;
    }
  }

  shop_icon {
    text: "hud:radar_ammugun";
    position: 146 136;
    text-size: 16 20;
    color: #FFFFFFFF;
    shadow: 0;
    font: 4;
  }

  shop_title {
    text: "Weapon shop";
    position: 168 137;
    letter-size: 0.446 1.9;
    color: $text;
    shadow: 0;
  }

  shop_cash {
    scope: player;
    text: "$12,450";
    position: 494 139;
    letter-size: 0.353 1.5;
    alignment: right;
    color: $accent;
    shadow: 0;
  }

  @group row1 {
    shop_row_back {
      position: 147.5 170.5;
      letter-size: 0 3.5555556;
      text-size: 324.5 0;
      use-box: true;
      box-color: $raised;
      shadow: 0;
    }

    shop_row_name {
      text: "Desert Eagle";
      position: 156 174;
      letter-size: 0.27 1.15;
      text-size: 320 24;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    shop_row_kind {
      text: "Pistol";
      position: 156 187.5;
      letter-size: 0.212 0.9;
      color: $dim;
      shadow: 0;
    }

    shop_row_price {
      text: "$1,200";
      position: 317 180;
      letter-size: 0.27 1.15;
      alignment: right;
      color: $text;
      shadow: 0;
    }
  }

  @group row2 {
    shop_row_back_2 {
      position: 147.5 210.5;
      letter-size: 0 3.5555556;
      text-size: 324.5 0;
      use-box: true;
      box-color: $raised;
      shadow: 0;
    }

    shop_row_name_2 {
      text: "Combat Shotgun";
      position: 156 214;
      letter-size: 0.27 1.15;
      text-size: 320 24;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    shop_row_kind_2 {
      text: "Shotgun";
      position: 156 227.5;
      letter-size: 0.212 0.9;
      color: $dim;
      shadow: 0;
    }

    shop_row_price_2 {
      text: "$3,800";
      position: 317 220;
      letter-size: 0.27 1.15;
      alignment: right;
      color: $accent;
      shadow: 0;
    }

    @group chosen {
      piece: frame 1;
      piece-place: 145 207.8 182 37.4;
      piece-screen: 1920 1080;
      piece-settings: "color" $accent "thickness" 1;

      shop_chosen_top {
        part: "frame_top";
        scope: player;
        text: "LD_SPAC:white";
        position: 145 207.8;
        text-size: 182 0.83;
        color: $accent;
        font: 4;
      }

      shop_chosen_bottom {
        part: "frame_bottom";
        scope: player;
        text: "LD_SPAC:white";
        position: 145 244.365;
        text-size: 182 0.835;
        color: $accent;
        font: 4;
      }

      shop_chosen_left {
        part: "frame_left";
        scope: player;
        text: "LD_SPAC:white";
        position: 145 208.63;
        text-size: 0.666 35.735;
        color: $accent;
        font: 4;
      }

      shop_chosen_right {
        part: "frame_right";
        scope: player;
        text: "LD_SPAC:white";
        position: 326.333 208.63;
        text-size: 0.667 35.735;
        color: $accent;
        font: 4;
      }
    }
  }

  @group row3 {
    shop_row_back_3 {
      position: 147.5 250.5;
      letter-size: 0 3.5555556;
      text-size: 324.5 0;
      use-box: true;
      box-color: $raised;
      shadow: 0;
    }

    shop_row_name_3 {
      text: "MP5";
      position: 156 254;
      letter-size: 0.27 1.15;
      text-size: 320 24;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    shop_row_kind_3 {
      text: "Submachine gun";
      position: 156 267.5;
      letter-size: 0.212 0.9;
      color: $dim;
      shadow: 0;
    }

    shop_row_price_3 {
      text: "$2,600";
      position: 317 260;
      letter-size: 0.27 1.15;
      alignment: right;
      color: $text;
      shadow: 0;
    }
  }

  @group row4 {
    shop_row_back_4 {
      position: 147.5 290.5;
      letter-size: 0 3.5555556;
      text-size: 324.5 0;
      use-box: true;
      box-color: $raised;
      shadow: 0;
    }

    shop_row_name_4 {
      text: "M4";
      position: 156 294;
      letter-size: 0.27 1.15;
      text-size: 320 24;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    shop_row_kind_4 {
      text: "Rifle";
      position: 156 307.5;
      letter-size: 0.212 0.9;
      color: $dim;
      shadow: 0;
    }

    shop_row_price_4 {
      text: "$4,500";
      position: 317 300;
      letter-size: 0.27 1.15;
      alignment: right;
      color: $text;
      shadow: 0;
    }
  }

  @group row5 {
    shop_row_back_5 {
      position: 147.5 330.5;
      letter-size: 0 3.5555556;
      text-size: 324.5 0;
      use-box: true;
      box-color: $raised;
      shadow: 0;
    }

    shop_row_name_5 {
      text: "Body armor";
      position: 156 334;
      letter-size: 0.27 1.15;
      text-size: 320 24;
      color: $text;
      shadow: 0;
      selectable: true;
    }

    shop_row_kind_5 {
      text: "Protection";
      position: 156 347.5;
      letter-size: 0.212 0.9;
      color: $dim;
      shadow: 0;
    }

    shop_row_price_5 {
      text: "$800";
      position: 317 340;
      letter-size: 0.27 1.15;
      alignment: right;
      color: $text;
      shadow: 0;
    }
  }

  @group details {
    shop_name {
      scope: player;
      text: "Combat Shotgun";
      position: 342 170;
      letter-size: 0.376 1.6;
      color: $text;
      shadow: 0;
    }

    shop_about {
      scope: player;
      text: "Strong up close, weak from~n~afar. Seven shells at a time.";
      position: 342 191;
      letter-size: 0.235 1;
      text-size: 500 10;
      color: $dim;
      shadow: 0;
    }

    shop_stat {
      text: "Damage";
      position: 342 227;
      letter-size: 0.235 1;
      color: $dim;
      shadow: 0;
    }

    @group stat_bar {
      piece: bar 1;
      piece-place: 394 229.5 100 6;
      piece-screen: 1920 1080;
      piece-settings: "full" 82 "color" $accent "background" $raised "border" 0 "direction" "across";

      shop_stat_bar_back {
        part: "bar_back";
        scope: player;
        text: "LD_SPAC:white";
        position: 394 229.5;
        text-size: 100 6;
        color: $raised;
        font: 4;
      }

      shop_stat_bar_fill {
        part: "bar_fill";
        scope: player;
        text: "LD_SPAC:white";
        position: 394 229.5;
        text-size: 82 6;
        color: $accent;
        font: 4;
      }
    }

    shop_stat_2 {
      text: "Range";
      position: 342 246;
      letter-size: 0.235 1;
      color: $dim;
      shadow: 0;
    }

    @group stat_bar_2 {
      piece: bar 1;
      piece-place: 394 248.5 100 6;
      piece-screen: 1920 1080;
      piece-settings: "full" 34 "color" $accent "background" $raised "border" 0 "direction" "across";

      shop_stat_bar_2_back {
        part: "bar_back";
        scope: player;
        text: "LD_SPAC:white";
        position: 394 248.5;
        text-size: 100 6;
        color: $raised;
        font: 4;
      }

      shop_stat_bar_2_fill {
        part: "bar_fill";
        scope: player;
        text: "LD_SPAC:white";
        position: 394 248.5;
        text-size: 34 6;
        color: $accent;
        font: 4;
      }
    }

    shop_stat_3 {
      text: "Speed";
      position: 342 265;
      letter-size: 0.235 1;
      color: $dim;
      shadow: 0;
    }

    @group stat_bar_3 {
      piece: bar 1;
      piece-place: 394 267.5 100 6;
      piece-screen: 1920 1080;
      piece-settings: "full" 58 "color" $accent "background" $raised "border" 0 "direction" "across";

      shop_stat_bar_3_back {
        part: "bar_back";
        scope: player;
        text: "LD_SPAC:white";
        position: 394 267.5;
        text-size: 100 6;
        color: $raised;
        font: 4;
      }

      shop_stat_bar_3_fill {
        part: "bar_fill";
        scope: player;
        text: "LD_SPAC:white";
        position: 394 267.5;
        text-size: 58 6;
        color: $accent;
        font: 4;
      }
    }

    shop_stat_4 {
      text: "Weight";
      position: 342 284;
      letter-size: 0.235 1;
      color: $dim;
      shadow: 0;
    }

    @group stat_bar_4 {
      piece: bar 1;
      piece-place: 394 286.5 100 6;
      piece-screen: 1920 1080;
      piece-settings: "full" 66 "color" $accent "background" $raised "border" 0 "direction" "across";

      shop_stat_bar_4_back {
        part: "bar_back";
        scope: player;
        text: "LD_SPAC:white";
        position: 394 286.5;
        text-size: 100 6;
        color: $raised;
        font: 4;
      }

      shop_stat_bar_4_fill {
        part: "bar_fill";
        scope: player;
        text: "LD_SPAC:white";
        position: 394 286.5;
        text-size: 66 6;
        color: $accent;
        font: 4;
      }
    }

    shop_ammo_label {
      scope: player;
      text: "Shells";
      position: 342 311;
      letter-size: 0.235 1;
      color: $dim;
      shadow: 0;
    }

    shop_ammo {
      scope: player;
      text: "7 x 4";
      position: 494 311;
      letter-size: 0.235 1;
      alignment: right;
      color: $text;
      shadow: 0;
    }

    @group buy {
      piece: button 1;
      piece-place: 342 340 96 29;
      piece-screen: 1920 1080;
      piece-settings: "text" "Buy $3,800" "text-color" $ink "color" $accent "corner" 5;

      shop_buy_top_left {
        part: "button_top_left";
        scope: player;
        text: "LD_BEAT:chit";
        position: 339.8333 337.4407;
        text-size: 12 15;
        color: $accent;
        font: 4;
      }

      shop_buy_top_right {
        part: "button_top_right";
        scope: player;
        text: "LD_BEAT:chit";
        position: 427.8333 337.4407;
        text-size: 12 15;
        color: $accent;
        font: 4;
      }

      shop_buy_bottom_left {
        part: "button_bottom_left";
        scope: player;
        text: "LD_BEAT:chit";
        position: 339.8333 356.4778;
        text-size: 12 15;
        color: $accent;
        font: 4;
      }

      shop_buy_bottom_right {
        part: "button_bottom_right";
        scope: player;
        text: "LD_BEAT:chit";
        position: 427.8333 356.4778;
        text-size: 12 15;
        color: $accent;
        font: 4;
      }

      shop_buy_fill {
        part: "button_fill";
        scope: player;
        text: "LD_SPAC:white";
        position: 345.3125 340;
        text-size: 89.375 29;
        color: $accent;
        font: 4;
      }

      shop_buy_sides {
        part: "button_sides";
        scope: player;
        text: "LD_SPAC:white";
        position: 342 344.125;
        text-size: 96 20.75;
        color: $accent;
        font: 4;
      }

      shop_buy_label {
        part: "button_label";
        scope: player;
        text: "Buy $3,800";
        position: 390 348.375;
        letter-size: 0.3 1.2;
        text-size: 16.5625 96;
        alignment: center;
        color: $ink;
        shadow: 0;
        selectable: true;
      }
    }

    @group close {
      piece: button 1;
      piece-place: 444 340 50 29;
      piece-screen: 1920 1080;
      piece-settings: "text" "Close" "text-color" $text "color" $raised "corner" 5;

      shop_close_top_left {
        part: "button_top_left";
        text: "LD_BEAT:chit";
        position: 441.8333 337.4407;
        text-size: 12 15;
        color: $raised;
        font: 4;
      }

      shop_close_top_right {
        part: "button_top_right";
        text: "LD_BEAT:chit";
        position: 483.8333 337.4407;
        text-size: 12 15;
        color: $raised;
        font: 4;
      }

      shop_close_bottom_left {
        part: "button_bottom_left";
        text: "LD_BEAT:chit";
        position: 441.8333 356.4778;
        text-size: 12 15;
        color: $raised;
        font: 4;
      }

      shop_close_bottom_right {
        part: "button_bottom_right";
        text: "LD_BEAT:chit";
        position: 483.8333 356.4778;
        text-size: 12 15;
        color: $raised;
        font: 4;
      }

      shop_close_fill {
        part: "button_fill";
        text: "LD_SPAC:white";
        position: 447.3125 340;
        text-size: 43.375 29;
        color: $raised;
        font: 4;
      }

      shop_close_sides {
        part: "button_sides";
        text: "LD_SPAC:white";
        position: 444 344.125;
        text-size: 50 20.75;
        color: $raised;
        font: 4;
      }

      shop_close_label {
        part: "button_label";
        text: "Close";
        position: 469 348.375;
        letter-size: 0.3 1.2;
        text-size: 16.5625 50;
        alignment: center;
        color: $text;
        shadow: 0;
        selectable: true;
      }
    }
  }
}
`;
